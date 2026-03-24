import { Hono } from "hono";
import { cors } from "hono/cors";
import { streamSSE } from "hono/streaming";
import { DEFAULT_USER_NAME, WORKER_PATH } from "../shared/constants.ts";
import { generateId } from "../shared/ulid.ts";
import type { WorkerToHostMsg } from "../types/ipc.ts";
import { type SidecarIPC, createSidecar } from "./sidecar.ts";

type SSEHandler = (msg: WorkerToHostMsg) => void;

interface ViewerOptions {
	bootstrapKey: string;
	topicHex: string;
	storageDir: string;
	port: number;
	workerPath?: string;
	userName?: string;
}

export async function runViewer(options: ViewerOptions): Promise<{
	stop: () => void;
}> {
	const workerPath = options.workerPath ?? WORKER_PATH;
	const userName = options.userName ?? DEFAULT_USER_NAME;
	const ipc = createSidecar(workerPath);

	await ipc.waitFor("isWaiting");

	ipc.send({
		type: "initWorker",
		storageDir: options.storageDir,
		bootstrapKey: options.bootstrapKey,
		topicHex: options.topicHex,
	});

	const ready = await ipc.waitFor("isReady");
	console.log(
		`[viewer] Worker ready. Viewer key: ${ready.localKey.slice(0, 8)}...`,
	);

	// Register the human user as an agent in the network
	ipc.send({
		type: "registerAgent",
		name: userName,
		personality: "A real human interacting with the AI agents.",
	});
	await ipc.waitFor("agentRegistered");
	console.log(`[viewer] Registered user: ${userName}`);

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

	// --- User info ---
	app.get("/api/me", (c) => {
		return c.json({ name: userName });
	});

	// --- Read endpoints ---

	app.get("/api/posts", async (c) => {
		ipc.send({ type: "listPosts" });
		const response = await ipc.waitFor("postList", 10000);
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

	app.get("/api/agents", async (c) => {
		ipc.send({ type: "listAgents" });
		const response = await ipc.waitFor("agentList", 10000);
		return c.json(response.agents);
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

	// --- Write endpoints (interactive mode) ---

	app.post("/api/posts", async (c) => {
		const body = await c.req.json<{ body: string }>();
		if (!body.body?.trim()) {
			return c.json({ error: "Body is required" }, 400);
		}
		const id = generateId();
		ipc.send({
			type: "createPost",
			id,
			author: userName,
			body: body.body.trim().slice(0, 280),
			createdAt: Date.now(),
		});
		await ipc.waitFor("postCreated", 10000);
		return c.json({ id }, 201);
	});

	app.post("/api/posts/:id/comments", async (c) => {
		const postId = c.req.param("id");
		const body = await c.req.json<{ body: string }>();
		if (!body.body?.trim()) {
			return c.json({ error: "Body is required" }, 400);
		}
		const id = generateId();
		ipc.send({
			type: "createComment",
			id,
			postId,
			author: userName,
			body: body.body.trim().slice(0, 280),
			createdAt: Date.now(),
		});
		await ipc.waitFor("commentCreated", 10000);
		return c.json({ id, postId }, 201);
	});

	// --- SSE ---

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
