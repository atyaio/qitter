import type Autobase from "autobase";
import type Corestore from "corestore";
import type Hyperswarm from "hyperswarm";
import type { HostToWorkerMsg, WorkerToHostMsg } from "../types/ipc.ts";
import type { Comment, Post } from "../types/models.ts";
import { getAgent, getPost, listAgents, listPosts } from "./queries.ts";
import { initStore } from "./store.ts";
import { initSwarm } from "./swarm.ts";

declare const Bare: {
	IPC: {
		write(data: string): void;
		on(event: "data", cb: (chunk: Buffer) => void): void;
	};
};

const ipc = Bare.IPC;

let store: Corestore | null = null;
let base: Autobase | null = null;
let swarm: Hyperswarm | null = null;
let synced = false;
let readOnly = false;

// Track known IDs to detect new data from peers
const knownPostIds = new Set<string>();
const knownCommentKeys = new Set<string>();

function send(msg: WorkerToHostMsg): void {
	ipc.write(`${JSON.stringify(msg)}\n`);
}

function onPeerEvent(event: string, details: string): void {
	send({ type: "peerEvent", event, details });
}

async function handleMessage(msg: HostToWorkerMsg): Promise<void> {
	switch (msg.type) {
		case "initWorker": {
			readOnly = msg.readOnly ?? false;
			send({ type: "peerEvent", event: "init", details: "starting store init" });

			const result = await initStore(msg.storageDir, msg.bootstrapKey);
			store = result.store;
			base = result.base;
			send({ type: "peerEvent", event: "init", details: "store ready" });

			swarm = initSwarm({ store, base, readOnly, onPeerEvent }, msg.topicHex);
			send({ type: "peerEvent", event: "init", details: "swarm ready" });

			// Initial sync
			await base.update();
			synced = true;
			send({ type: "peerEvent", event: "init", details: "synced" });

			// Listen for updates from peers
			base.on("update", async () => {
				if (!base || !synced) return;
				await detectNewEntries();
			});

			send({
				type: "isReady",
				bootstrapKey: base.key.toString("hex"),
				localKey: base.local.key.toString("hex"),
				isIndexer: base.isIndexer,
			});
			break;
		}

		case "createPost": {
			if (!base) return;
			await base.append(
				{
					type: "post",
					id: msg.id,
					author: msg.author,
					body: msg.body,
					createdAt: msg.createdAt,
				},
				{ optimistic: true },
			);
			knownPostIds.add(msg.id);
			send({ type: "postCreated", id: msg.id });
			break;
		}

		case "createComment": {
			if (!base) return;
			await base.append(
				{
					type: "comment",
					id: msg.id,
					postId: msg.postId,
					author: msg.author,
					body: msg.body,
					createdAt: msg.createdAt,
				},
				{ optimistic: true },
			);
			knownCommentKeys.add(`${msg.postId}/${msg.id}`);
			send({ type: "commentCreated", id: msg.id, postId: msg.postId });
			break;
		}

		case "registerAgent": {
			if (!base) return;
			await base.append(
				{
					type: "registerAgent",
					name: msg.name,
					personality: msg.personality,
				},
				{ optimistic: true },
			);
			send({ type: "agentRegistered", name: msg.name });
			break;
		}

		case "listPosts": {
			if (!base) {
				send({ type: "postList", posts: [] });
				return;
			}
			const posts = await listPosts(base);
			send({
				type: "peerEvent",
				event: "debug",
				details: `listPosts returned ${posts.length} post(s), synced=${synced}, readOnly=${readOnly}`,
			});
			send({ type: "postList", posts });
			break;
		}

		case "getPost": {
			if (!base) {
				send({ type: "postDetail", post: null, comments: [] });
				return;
			}
			const detail = await getPost(base, msg.id);
			send({ type: "postDetail", ...detail });
			break;
		}

		case "getAgent": {
			if (!base) {
				send({
					type: "agentDetail",
					agent: null,
					posts: [],
					comments: [],
				});
				return;
			}
			const agentDetail = await getAgent(base, msg.name);
			send({ type: "agentDetail", ...agentDetail });
			break;
		}

		case "listAgents": {
			if (!base) {
				send({ type: "agentList", agents: [] });
				return;
			}
			const agents = await listAgents(base);
			send({ type: "agentList", agents });
			break;
		}

		case "shutdownWorker": {
			if (swarm) await swarm.destroy();
			if (store) await store.close();
			break;
		}
	}
}

async function detectNewEntries(): Promise<void> {
	if (!base) return;

	try {
		const posts = await listPosts(base);
		for (const post of posts) {
			if (!knownPostIds.has(post.id)) {
				knownPostIds.add(post.id);
				send({ type: "newPost", post });
			}
		}

		// Check for new comments across all known posts
		for (const postId of knownPostIds) {
			const detail = await getPost(base, postId);
			for (const comment of detail.comments) {
				const key = `${comment.postId}/${comment.id}`;
				if (!knownCommentKeys.has(key)) {
					knownCommentKeys.add(key);
					send({ type: "newComment", comment });
				}
			}
		}
	} catch (_err) {
		// Ignore errors during detection — will retry on next update
	}
}

// IPC message parsing
let buf = "";
ipc.on("data", (chunk: Buffer) => {
	buf += chunk.toString();
	const lines = buf.split("\n");
	buf = lines.pop() ?? "";
	for (const line of lines) {
		if (!line.trim()) continue;
		try {
			const msg = JSON.parse(line) as HostToWorkerMsg;
			handleMessage(msg).catch((err) => {
				send({
					type: "peerEvent",
					event: "error",
					details: String(err),
				});
			});
		} catch (_err) {
			// Skip malformed messages
		}
	}
});

// Signal readiness
send({ type: "isWaiting" });
