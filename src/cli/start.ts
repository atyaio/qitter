import { type ChildProcess, execSync, spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { runAgent } from "../host/agent.ts";
import { runViewer } from "../host/viewer.ts";
import {
	DEFAULT_AGENTS,
	DEFAULT_PORT,
	TOPIC_SEED,
	WORKER_PATH,
} from "../shared/constants.ts";
import { hashTopic } from "../shared/crypto.ts";

function parseArgs(argv: string[]): {
	agents: number;
	port: number;
	topic: string;
	name: string;
	prompt: string | undefined;
} {
	let agents = DEFAULT_AGENTS;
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

	// Clean storage from previous runs (different network keys cause stale state)
	rmSync(resolve("./storage"), { recursive: true, force: true });

	// Build worker
	console.log("Building worker...");
	execSync("bun run build:worker", { stdio: "inherit" });
	console.log("Worker built.\n");

	const stoppers: Array<{ stop: () => void }> = [];

	// Launch first agent (creates network)
	console.log(`Starting ${args.agents} agent(s) and viewer...\n`);

	if (args.prompt) {
		console.log(`Topic prompt: "${args.prompt}"\n`);
	}

	const firstAgent = await runAgent({
		storageDir: resolve("./storage/agent-0"),
		bootstrapKey: null,
		topicHex,
		workerPath,
		prompt: args.prompt,
	});
	stoppers.push(firstAgent);

	const bootstrapKey = firstAgent.bootstrapKey;
	console.log(`\nNetwork created. Bootstrap key: ${bootstrapKey}\n`);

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

	// Launch remaining agents
	for (let i = 1; i < args.agents; i++) {
		await new Promise((r) => setTimeout(r, 15000));
		const agent = await runAgent({
			storageDir: resolve(`./storage/agent-${i}`),
			bootstrapKey,
			topicHex,
			workerPath,
			prompt: args.prompt,
		});
		stoppers.push(agent);
	}

	// Start Vite dev server for the frontend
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

	console.log(`\nAll ${args.agents} agents + viewer running.`);
	console.log(`API server: http://localhost:${args.port}`);
	console.log("Web app: http://localhost:5173\n");

	// Graceful shutdown
	process.on("SIGINT", () => {
		console.log("\nShutting down...");
		vite.kill();
		for (const s of stoppers) {
			s.stop();
		}
		setTimeout(() => process.exit(0), 1500);
	});
}

main().catch(console.error);
