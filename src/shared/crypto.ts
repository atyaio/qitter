import { createHash } from "node:crypto";

export function hashTopic(seed: string): string {
	return createHash("sha256").update(seed).digest("hex");
}
