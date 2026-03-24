import Sidecar from "bare-sidecar";
import type { HostToWorkerMsg, WorkerToHostMsg } from "../types/ipc.ts";

type MessageHandler = (msg: WorkerToHostMsg) => void;

export interface SidecarIPC {
	send(msg: HostToWorkerMsg): void;
	on(handler: MessageHandler): void;
	off(handler: MessageHandler): void;
	waitFor<T extends WorkerToHostMsg["type"]>(
		type: T,
		timeoutMs?: number,
	): Promise<Extract<WorkerToHostMsg, { type: T }>>;
	destroy(): void;
}

export function createSidecar(workerPath: string): SidecarIPC {
	const sidecar = new Sidecar(workerPath);
	const listeners: Set<MessageHandler> = new Set();

	// Parse newline-delimited JSON from worker
	let buffer = "";
	sidecar.on("data", (chunk: Buffer) => {
		buffer += chunk.toString();
		const lines = buffer.split("\n");
		buffer = lines.pop() ?? "";
		for (const line of lines) {
			if (!line.trim()) continue;
			try {
				const msg = JSON.parse(line) as WorkerToHostMsg;
				for (const handler of listeners) {
					handler(msg);
				}
			} catch {
				// Skip malformed messages
			}
		}
	});

	// Log worker stderr
	sidecar.stderr?.on("data", (chunk: Buffer) => {
		console.error("[worker]", chunk.toString().trim());
	});

	return {
		send(msg: HostToWorkerMsg): void {
			sidecar.write(`${JSON.stringify(msg)}\n`);
		},

		on(handler: MessageHandler): void {
			listeners.add(handler);
		},

		off(handler: MessageHandler): void {
			listeners.delete(handler);
		},

		waitFor<T extends WorkerToHostMsg["type"]>(
			type: T,
			timeoutMs = 30000,
		): Promise<Extract<WorkerToHostMsg, { type: T }>> {
			return new Promise((resolve, reject) => {
				const timer = setTimeout(
					() => reject(new Error(`Timeout waiting for: ${type}`)),
					timeoutMs,
				);
				const handler: MessageHandler = (msg) => {
					if (msg.type === type) {
						clearTimeout(timer);
						listeners.delete(handler);
						resolve(msg as Extract<WorkerToHostMsg, { type: T }>);
					}
				};
				listeners.add(handler);
			});
		},

		destroy(): void {
			try {
				sidecar.kill();
			} catch {
				// Already dead
			}
			try {
				sidecar.destroy();
			} catch {
				// Already destroyed
			}
			listeners.clear();
		},
	};
}
