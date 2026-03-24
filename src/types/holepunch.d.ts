declare module "corestore" {
	interface Hypercore {
		key: Buffer;
		length: number;
	}

	interface GetOptions {
		key?: Buffer;
		active?: boolean;
		name?: string;
	}

	class Corestore {
		constructor(storageDir: string);
		get(opts: GetOptions | string): Hypercore;
		replicate(stream: NodeJS.ReadWriteStream): void;
		close(): Promise<void>;
	}

	export default Corestore;
}

declare module "autobase" {
	import type Corestore from "corestore";

	interface AutobaseHost {
		addWriter(key: Buffer, opts: { indexer: boolean }): Promise<void>;
		removeWriter(key: Buffer): Promise<void>;
	}

	interface AutobaseNode {
		value: Record<string, unknown>;
	}

	interface AutobaseOptions {
		valueEncoding: string;
		optimistic?: boolean;
		ackInterval?: number;
		open: (store: ViewStore) => unknown;
		apply: (
			nodes: AutobaseNode[],
			view: unknown,
			host: AutobaseHost,
		) => Promise<void>;
	}

	interface ViewStore {
		get(name: string): unknown;
	}

	class Autobase {
		constructor(
			store: Corestore,
			bootstrapKey: Buffer | null,
			opts: AutobaseOptions,
		);
		ready(): Promise<void>;
		update(): Promise<void>;
		append(
			value: Record<string, unknown>,
			opts?: { optimistic: boolean },
		): Promise<void>;
		key: Buffer;
		discoveryKey: Buffer;
		local: { key: Buffer };
		view: unknown;
		isIndexer: boolean;
		on(event: "update", cb: () => void): void;
		off(event: "update", cb: () => void): void;
	}

	export default Autobase;
}

declare module "hyperbee" {
	interface HyperbeeOptions {
		keyEncoding: string;
		valueEncoding: string;
	}

	interface HyperbeeEntry<T = Record<string, unknown>> {
		key: string;
		value: T;
	}

	interface ReadStreamOptions {
		gte?: string;
		gt?: string;
		lte?: string;
		lt?: string;
		reverse?: boolean;
		limit?: number;
	}

	class Hyperbee {
		constructor(core: unknown, opts: HyperbeeOptions);
		put(key: string, value: Record<string, unknown>): Promise<void>;
		get<T = Record<string, unknown>>(
			key: string,
		): Promise<HyperbeeEntry<T> | null>;
		del(key: string): Promise<void>;
		createReadStream(opts?: ReadStreamOptions): AsyncIterable<HyperbeeEntry>;
	}

	export default Hyperbee;
}

declare module "hyperswarm" {
	interface JoinOptions {
		client?: boolean;
		server?: boolean;
	}

	class Hyperswarm {
		constructor();
		join(topic: Buffer, opts?: JoinOptions): void;
		leave(topic: Buffer): Promise<void>;
		on(
			event: "connection",
			cb: (conn: NodeJS.ReadWriteStream, peerInfo: unknown) => void,
		): void;
		destroy(): Promise<void>;
	}

	export default Hyperswarm;
}

declare module "protomux" {
	interface ChannelOptions {
		protocol: string;
		onopen?: () => void;
		onclose?: () => void;
	}

	interface MessageOptions {
		encoding: unknown;
		onmessage: (data: string) => void;
	}

	interface MessageHandle {
		send(data: string): void;
	}

	interface Channel {
		addMessage(opts: MessageOptions): MessageHandle;
		open(): void;
		close(): void;
	}

	class Protomux {
		static from(stream: NodeJS.ReadWriteStream): Protomux;
		createChannel(opts: ChannelOptions): Channel | null;
	}

	export default Protomux;
}

declare module "compact-encoding" {
	interface Encoding {
		preencode(state: unknown, value: unknown): void;
		encode(state: unknown, value: unknown): void;
		decode(state: unknown): unknown;
	}

	const c: {
		string: Encoding;
		buffer: Encoding;
		uint: Encoding;
		json: Encoding;
	};

	export default c;
}

declare module "bare-sidecar" {
	class Sidecar {
		constructor(workerPath: string);
		write(data: string): void;
		on(event: "data", cb: (chunk: Buffer) => void): void;
		on(event: "error", cb: (err: Error) => void): void;
		stderr: {
			on(event: "data", cb: (chunk: Buffer) => void): void;
		} | null;
		kill(): void;
		destroy(): void;
	}

	export default Sidecar;
}
