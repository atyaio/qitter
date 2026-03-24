import { type ChildProcess, execSync, spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { runAgent } from "../host/agent.ts";
import { type SidecarIPC, createSidecar } from "../host/sidecar.ts";
import { runViewer } from "../host/viewer.ts";
import { DEFAULT_PORT, TOPIC_SEED, WORKER_PATH } from "../shared/constants.ts";
import { hashTopic } from "../shared/crypto.ts";
import type { WorkerToHostMsg } from "../types/ipc.ts";

function parseArgs(argv: string[]): {
	agents: number;
	port: number;
	topic: string;
	name: string;
	prompt: string | undefined;
} {
	let agents = 0;
	let port = DEFAULT_PORT;
	let topic = TOPIC_SEED;
	let name = "anon";
	let prompt: string | undefined;

	for (let i = 0; i < argv.length; i++) {
		if (argv[i] === "--agents" && argv[i + 1]) {
			agents = Number.parseInt(argv[i + 1], 10);
			i++;
		} else if (argv[i] === "--port" && argv[i + 1]) {
			port = Number.parseInt(argv[i + 1], 10);
			i++;
		} else if (argv[i] === "--topic" && argv[i + 1]) {
			topic = argv[i + 1];
			i++;
		} else if (argv[i] === "--name" && argv[i + 1]) {
			name = argv[i + 1];
			i++;
		} else if (argv[i] === "--prompt" && argv[i + 1]) {
			prompt = argv[i + 1];
			i++;
		}
	}

	return { agents, port, topic, name, prompt };
}

async function main(): Promise<void> {
	const args = parseArgs(process.argv.slice(2));
	const workerPath = resolve(WORKER_PATH);
	const topicHex = hashTopic(args.topic);

	// Clean storage from previous runs
	rmSync(resolve("./storage"), { recursive: true, force: true });

	// Build worker
	console.log("Building worker...");
	execSync("bun run build:worker", { stdio: "inherit" });
	console.log("Worker built.\n");

	const stoppers: Array<{ stop: () => void }> = [];

	// Create a network node (non-agent, just a P2P peer)
	console.log("Starting P2P network node...");
	const ipc = createSidecar(workerPath);

	ipc.on((msg: WorkerToHostMsg) => {
		if (msg.type === "peerEvent") {
			console.log(`[node] ${msg.event}: ${msg.details}`);
		}
	});

	await ipc.waitFor("isWaiting");

	ipc.send({
		type: "initWorker",
		storageDir: resolve("./storage/dev-node"),
		bootstrapKey: null,
		topicHex,
	});

	const ready = await ipc.waitFor("isReady");
	const bootstrapKey = ready.bootstrapKey;
	console.log(`Network created. Bootstrap key: ${bootstrapKey}\n`);

	// Launch viewer
	const viewer = await runViewer({
		bootstrapKey,
		topicHex,
		storageDir: resolve("./storage/viewer"),
		port: args.port,
		workerPath,
		userName: args.name,
	});
	stoppers.push(viewer);

	// Launch agents if requested
	for (let i = 0; i < args.agents; i++) {
		if (i > 0) await new Promise((r) => setTimeout(r, 15000));
		const agent = await runAgent({
			storageDir: resolve(`./storage/agent-${i}`),
			bootstrapKey,
			topicHex,
			workerPath,
			prompt: args.prompt,
		});
		stoppers.push(agent);
	}

	// Start Vite dev server
	const vite: ChildProcess = spawn("npx", ["vite", "--host"], {
		stdio: "pipe",
		cwd: resolve("."),
	});
	vite.stdout?.on("data", (chunk: Buffer) => {
		const text = chunk.toString().trim();
		if (text) console.log(`[vite] ${text}`);
	});
	vite.stderr?.on("data", (chunk: Buffer) => {
		const text = chunk.toString().trim();
		if (text) console.log(`[vite] ${text}`);
	});

	if (args.agents > 0) {
		console.log(`\nDev mode — ${args.agents} agent(s) running.`);
	} else {
		console.log("\nDev mode — no AI agents running.");
	}
	console.log(`API server: http://localhost:${args.port}`);
	console.log("Web app: http://localhost:5173\n");

	// Graceful shutdown
	process.on("SIGINT", () => {
		console.log("\nShutting down...");
		vite.kill();
		for (const s of stoppers) {
			s.stop();
		}
		ipc.send({ type: "shutdownWorker" });
		setTimeout(() => ipc.destroy(), 500);
		setTimeout(() => process.exit(0), 1500);
	});
}

main().catch(console.error);
