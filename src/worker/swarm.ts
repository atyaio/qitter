import type Autobase from "autobase";
import c from "compact-encoding";
import type Corestore from "corestore";
import Hyperswarm from "hyperswarm";
import Protomux from "protomux";
import { BOOTSTRAP_PROTOCOL, WRITERS_PROTOCOL } from "../shared/constants.ts";

interface SwarmContext {
	store: Corestore;
	base: Autobase;
	readOnly: boolean;
	onPeerEvent: (event: string, details: string) => void;
}

export function initSwarm(ctx: SwarmContext, topicHex: string): Hyperswarm {
	const { store, base, readOnly, onPeerEvent } = ctx;
	const swarm = new Hyperswarm();

	const topicBuf = Buffer.from(topicHex, "hex");
	swarm.join(topicBuf, { client: true, server: true });
	swarm.join(base.discoveryKey, { client: true, server: true });

	onPeerEvent(
		"swarm",
		`joined topics: ${topicHex.slice(0, 8)}... and discoveryKey=${base.discoveryKey.toString("hex").slice(0, 8)}...`,
	);

	swarm.on("connection", (conn: NodeJS.ReadWriteStream) => {
		store.replicate(conn);
		onPeerEvent("connected", "peer connected");

		const mux = Protomux.from(conn);

		// Channel 1: Bootstrap key exchange
		let bootstrapMsg: { send(data: string): void } | null = null;
		const bootstrapChannel = mux.createChannel({
			protocol: BOOTSTRAP_PROTOCOL,
			onopen() {
				if (base?.key) {
					bootstrapMsg?.send(base.key.toString("hex"));
				}
			},
		});

		if (bootstrapChannel) {
			bootstrapMsg = bootstrapChannel.addMessage({
				encoding: c.string,
				onmessage(_keyHex: string) {
					// Bootstrap key received — in our architecture the host
					// already passes the bootstrap key via IPC, so this is
					// primarily for propagation to brand-new peers.
				},
			});
			bootstrapChannel.open();
		}

		// Channel 2: Writer key exchange
		let writerMsg: { send(data: string): void } | null = null;
		const writerChannel = mux.createChannel({
			protocol: WRITERS_PROTOCOL,
			onopen() {
				if (base?.local?.key) {
					writerMsg?.send(base.local.key.toString("hex"));
				}
			},
		});

		if (writerChannel) {
			writerMsg = writerChannel.addMessage({
				encoding: c.string,
				onmessage(peerKeyHex: string) {
					if (peerKeyHex.length !== 64) return;

					// Activate the peer's core for replication
					store.get({
						key: Buffer.from(peerKeyHex, "hex"),
						active: true,
					});

					// Only writers append addWriter operations
					if (!readOnly) {
						base.append({ addWriter: peerKeyHex }, { optimistic: true });
					}

					onPeerEvent("writerAdded", peerKeyHex);
				},
			});
			writerChannel.open();
		}
	});

	return swarm;
}
