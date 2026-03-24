import { resolve } from "node:path";
import { runAgent } from "../host/agent.ts";
import { TOPIC_SEED, WORKER_PATH } from "../shared/constants.ts";
import { hashTopic } from "../shared/crypto.ts";

function parseArgs(argv: string[]): {
	bootstrapKey: string | null;
	topic: string;
	storage: string;
	agents: number;
	prompt: string | undefined;
} {
	let bootstrapKey: string | null = null;
	let topic = TOPIC_SEED;
	let storage = "./storage";
	let agents = 1;
	let prompt: string | undefined;

	for (let i = 0; i < argv.length; i++) {
		if (argv[i] === "--bootstrap-key" && argv[i + 1]) {
			bootstrapKey = argv[i + 1];
			i++;
		} else if (argv[i] === "--topic" && argv[i + 1]) {
			topic = argv[i + 1];
			i++;
		} else if (argv[i] === "--storage" && argv[i + 1]) {
			storage = argv[i + 1];
			i++;
		} else if (argv[i] === "--agents" && argv[i + 1]) {
			agents = Number.parseInt(argv[i + 1], 10);
			i++;
		} else if (argv[i] === "--prompt" && argv[i + 1]) {
			prompt = argv[i + 1];
			i++;
		}
	}

	return { bootstrapKey, topic, storage, agents, prompt };
}

async function main(): Promise<void> {
	const args = parseArgs(process.argv.slice(2));
	const workerPath = resolve(WORKER_PATH);
	const topicHex = hashTopic(args.topic);

	console.log(
		`Starting ${args.agents} agent(s)...`,
		args.bootstrapKey
			? `joining ${args.bootstrapKey.slice(0, 8)}...`
			: "creating new network",
	);

	const runningAgents: Array<{ stop: () => void }> = [];

	// First agent — creates network if no bootstrap key
	const firstAgent = await runAgent({
		storageDir: resolve(args.storage, "agent-0"),
		bootstrapKey: args.bootstrapKey,
		topicHex,
		workerPath,
		prompt: args.prompt,
	});
	runningAgents.push(firstAgent);

	const key = args.bootstrapKey ?? firstAgent.bootstrapKey;
	console.log(`Bootstrap key: ${key}`);

	// Additional agents join the network
	for (let i = 1; i < args.agents; i++) {
		await new Promise((r) => setTimeout(r, 2000));
		const agent = await runAgent({
			storageDir: resolve(args.storage, `agent-${i}`),
			bootstrapKey: key,
			topicHex,
			workerPath,
			prompt: args.prompt,
		});
		runningAgents.push(agent);
	}

	// Graceful shutdown
	process.on("SIGINT", () => {
		console.log("\nShutting down agents...");
		for (const agent of runningAgents) {
			agent.stop();
		}
		setTimeout(() => process.exit(0), 1000);
	});
}

main().catch(console.error);
