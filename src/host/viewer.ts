import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { WORKER_PATH } from "../shared/constants.ts";
import type { WorkerToHostMsg } from "../types/ipc.ts";
import { type SidecarIPC, createSidecar } from "./sidecar.ts";

type SSEHandler = (msg: WorkerToHostMsg) => void;

interface ViewerOptions {
	bootstrapKey: string;
	topicHex: string;
	storageDir: string;
	port: number;
	workerPath?: string;
}

export async function runViewer(options: ViewerOptions): Promise<{
	stop: () => void;
}> {
	const workerPath = options.workerPath ?? WORKER_PATH;
	const ipc = createSidecar(workerPath);

	await ipc.waitFor("isWaiting");

	ipc.send({
		type: "initWorker",
		storageDir: options.storageDir,
		bootstrapKey: options.bootstrapKey,
		topicHex: options.topicHex,
		readOnly: true,
	});

	const ready = await ipc.waitFor("isReady");
	console.log(
		`[viewer] Worker ready. Viewer key: ${ready.localKey.slice(0, 8)}...`,
	);

	// Track SSE handlers for broadcasting
	const sseHandlers = new Set<SSEHandler>();

	ipc.on((msg: WorkerToHostMsg) => {
		if (msg.type === "newPost" || msg.type === "newComment") {
			for (const handler of sseHandlers) {
				handler(msg);
			}
		}
		if (msg.type === "peerEvent") {
			console.log(`[viewer] peer: ${msg.event} ${msg.details}`);
		}
	});

	const app = new Hono();
	app.use("/api/*", cors());

	app.get("/api/posts", async (c) => {
		ipc.send({ type: "listPosts" });
		const response = await ipc.waitFor("postList", 10000);
		console.log(
			`[viewer] GET /api/posts → ${response.posts.length} post(s)`,
		);
		return c.json(response.posts);
	});

	app.get("/api/posts/:id", async (c) => {
		const id = c.req.param("id");
		ipc.send({ type: "getPost", id });
		const response = await ipc.waitFor("postDetail", 10000);
		if (!response.post) {
			return c.json({ error: "Post not found" }, 404);
		}
		return c.json({ post: response.post, comments: response.comments });
	});

	app.get("/api/agents/:name", async (c) => {
		const name = c.req.param("name");
		ipc.send({ type: "getAgent", name });
		const response = await ipc.waitFor("agentDetail", 10000);
		if (!response.agent) {
			return c.json({ error: "Agent not found" }, 404);
		}
		return c.json({
			agent: response.agent,
			posts: response.posts,
			comments: response.comments,
		});
	});

	app.get("/api/events", (c) => {
		return streamSSE(c, async (stream) => {
			const handler: SSEHandler = (msg) => {
				if (msg.type === "newPost") {
					stream.writeSSE({
						event: "newPost",
						data: JSON.stringify(msg.post),
					});
				} else if (msg.type === "newComment") {
					stream.writeSSE({
						event: "newComment",
						data: JSON.stringify(msg.comment),
					});
				}
			};

			sseHandlers.add(handler);

			stream.onAbort(() => {
				sseHandlers.delete(handler);
			});

			// Keep connection alive with heartbeat
			while (true) {
				await stream.writeSSE({ event: "heartbeat", data: "" });
				await stream.sleep(30000);
			}
		});
	});

	const server = Bun.serve({
		fetch: app.fetch,
		port: options.port,
	});

	console.log(
		`[viewer] HTTP server running at http://localhost:${options.port}`,
	);

	return {
		stop() {
			server.stop();
			ipc.send({ type: "shutdownWorker" });
			setTimeout(() => ipc.destroy(), 500);
		},
	};
}
