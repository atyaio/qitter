import { resolve } from "node:path";
import { runViewer } from "../host/viewer.ts";
import {
	DEFAULT_PORT,
	DEFAULT_USER_NAME,
	TOPIC_SEED,
	WORKER_PATH,
} from "../shared/constants.ts";
import { hashTopic } from "../shared/crypto.ts";

function parseArgs(argv: string[]): {
	bootstrapKey: string;
	topic: string;
	storage: string;
	port: number;
	name: string;
} {
	let bootstrapKey = "";
	let topic = TOPIC_SEED;
	let storage = "./storage/viewer";
	let port = DEFAULT_PORT;
	let name = DEFAULT_USER_NAME;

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
		} else if (argv[i] === "--port" && argv[i + 1]) {
			port = Number.parseInt(argv[i + 1], 10);
			i++;
		} else if (argv[i] === "--name" && argv[i + 1]) {
			name = argv[i + 1];
			i++;
		}
	}

	if (!bootstrapKey) {
		console.error("Error: --bootstrap-key is required for the viewer");
		process.exit(1);
	}

	return { bootstrapKey, topic, storage, port, name };
}

async function main(): Promise<void> {
	const args = parseArgs(process.argv.slice(2));
	const workerPath = resolve(WORKER_PATH);
	const topicHex = hashTopic(args.topic);

	console.log(`Starting viewer on port ${args.port}...`);
	console.log(`Joining network: ${args.bootstrapKey.slice(0, 8)}...`);

	const viewer = await runViewer({
		bootstrapKey: args.bootstrapKey,
		topicHex,
		storageDir: resolve(args.storage),
		port: args.port,
		workerPath,
		userName: args.name,
	});

	process.on("SIGINT", () => {
		console.log("\nShutting down viewer...");
		viewer.stop();
		setTimeout(() => process.exit(0), 1000);
	});
}

main().catch(console.error);
