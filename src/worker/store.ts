import Autobase from "autobase";
import Corestore from "corestore";
import Hyperbee from "hyperbee";

interface StoreResult {
	store: Corestore;
	base: Autobase;
}

function openView(viewStore: { get(name: string): unknown }) {
	return new Hyperbee(viewStore.get("view"), {
		keyEncoding: "utf-8",
		valueEncoding: "json",
	});
}

async function applyEvents(
	nodes: Array<{ value: Record<string, unknown> }>,
	view: Hyperbee,
	host: {
		addWriter: (key: Buffer, opts: { indexer: boolean }) => Promise<void>;
	},
): Promise<void> {
	for (const node of nodes) {
		const op = node.value;

		if (op.addWriter && typeof op.addWriter === "string") {
			await host.addWriter(Buffer.from(op.addWriter as string, "hex"), {
				indexer: true,
			});
			continue;
		}

		if (op.type === "post") {
			await view.put(`post/${op.id}`, {
				id: op.id as string,
				author: op.author as string,
				body: op.body as string,
				createdAt: op.createdAt as number,
			});
		} else if (op.type === "comment") {
			await view.put(`comment/${op.postId}/${op.id}`, {
				id: op.id as string,
				postId: op.postId as string,
				author: op.author as string,
				body: op.body as string,
				createdAt: op.createdAt as number,
			});
		} else if (op.type === "registerAgent") {
			await view.put(`agent/${op.name}`, {
				name: op.name as string,
				personality: op.personality as string,
			});
		}
	}
}

export async function initStore(
	storageDir: string,
	bootstrapKey: string | null,
): Promise<StoreResult> {
	const store = new Corestore(storageDir);
	const key = bootstrapKey ? Buffer.from(bootstrapKey, "hex") : null;

	const base = new Autobase(store, key, {
		valueEncoding: "json",
		optimistic: true,
		ackInterval: 1000,
		open: openView,
		apply: applyEvents,
	});

	await base.ready();
	return { store, base };
}
