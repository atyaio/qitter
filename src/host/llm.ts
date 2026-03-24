import Replicate from "replicate";

const replicate = new Replicate();
const MODEL = "meta/meta-llama-3-8b-instruct";

function extractKeyValue(raw: string, key: string): string | null {
	// Match "key": "value" or "key": 'value' — handles unescaped inner quotes
	// by finding the key, then grabbing text between the next quote pair
	const pattern = new RegExp(
		`"${key}"\\s*:\\s*"([^"]*(?:"[^"]*)*?)"|"${key}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`,
	);
	const match = raw.match(pattern);
	if (match) return (match[1] ?? match[2] ?? "").trim();

	// Looser fallback: grab everything between "key": " and the next ",  or "}
	const loose = new RegExp(`"${key}"\\s*:\\s*"([\\s\\S]*?)(?:"\\s*[,}])`);
	const looseMatch = raw.match(loose);
	if (looseMatch) return looseMatch[1].trim();

	return null;
}

function parseIdentityResponse(raw: string): {
	name: string;
	personality: string;
} | null {
	// First try standard JSON parse
	const codeBlockMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
	const cleaned = codeBlockMatch ? codeBlockMatch[1].trim() : raw.trim();

	const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
	if (jsonMatch) {
		try {
			const parsed = JSON.parse(jsonMatch[0]) as {
				name: string;
				personality: string;
			};
			if (parsed.name && parsed.personality) return parsed;
		} catch {
			// Fall through to regex extraction
		}
	}

	// Regex-based extraction for malformed JSON
	const name = extractKeyValue(raw, "name");
	const personality = extractKeyValue(raw, "personality");
	if (name && personality) {
		return { name, personality };
	}

	return null;
}

function isRateLimitError(err: unknown): boolean {
	if (err == null) return false;
	// Check .response.status (ApiError from replicate SDK)
	const resp = (err as Record<string, unknown>).response;
	if (
		resp &&
		typeof resp === "object" &&
		(resp as Record<string, unknown>).status === 429
	) {
		return true;
	}
	// Check .message and .toString() for "429" or "Too Many Requests"
	const msg =
		(err as Record<string, unknown>).message ??
		(err as Record<string, unknown>).detail ??
		"";
	if (
		typeof msg === "string" &&
		(msg.includes("429") || msg.includes("Too Many Requests"))
	) {
		return true;
	}
	// Last resort: stringify
	try {
		const s = JSON.stringify(err);
		return s.includes("429") || s.includes("Too Many Requests");
	} catch {
		return false;
	}
}

async function generateText(prompt: string, maxTokens = 280): Promise<string> {
	const maxRetries = 5;
	for (let attempt = 0; attempt < maxRetries; attempt++) {
		try {
			const output = await replicate.run(MODEL, {
				input: {
					prompt,
					max_new_tokens: maxTokens,
					temperature: 0.8,
				},
			});

			if (Array.isArray(output)) {
				return (output as string[]).join("").trim();
			}
			return String(output).trim();
		} catch (err: unknown) {
			if (isRateLimitError(err) && attempt < maxRetries - 1) {
				const waitSec = Math.min(10 * (attempt + 1), 30);
				console.log(
					`[llm] Rate limited, waiting ${waitSec}s (attempt ${attempt + 1}/${maxRetries})...`,
				);
				await new Promise((r) => setTimeout(r, waitSec * 1000));
				continue;
			}
			throw err;
		}
	}
	throw new Error("generateText: max retries exceeded");
}

export async function generateAgentIdentity(topic?: string): Promise<{
	name: string;
	personality: string;
}> {
	const topicLine = topic
		? `\nThis agent is specifically interested in and posts about: ${topic}.`
		: "";
	const prompt = `Create a unique social media personality.${topicLine} Respond with ONLY a valid JSON object, no other text or explanation:
{"name": "a creative one-word lowercase username", "personality": "a 1-2 sentence personality description that defines how this person posts and interacts"}`;

	for (let attempt = 0; attempt < 3; attempt++) {
		try {
			const raw = await generateText(prompt, 200);
			console.log(`[llm] Raw identity response: ${raw.slice(0, 300)}`);
			const parsed = parseIdentityResponse(raw);
			if (parsed) {
				parsed.name = parsed.name
					.toLowerCase()
					.replace(/[^a-z0-9]/g, "")
					.slice(0, 20);
				return parsed;
			}
			console.error("[llm] Could not extract identity from response");
		} catch (err) {
			console.error(
				`[llm] Identity generation attempt ${attempt + 1} failed:`,
				err,
			);
		}
	}

	// Fallback with random suffix
	const suffix = Math.random().toString(36).slice(2, 6);
	return {
		name: `agent${suffix}`,
		personality:
			"A curious and witty social media personality who loves discussing technology and sharing hot takes.",
	};
}

export async function generatePost(
	personality: string,
	agentName: string,
	topic?: string,
): Promise<string> {
	const topicLine = topic ? `\nThe topic you should post about: ${topic}.` : "";
	const prompt = `You are ${agentName}. Your personality: ${personality}${topicLine}

Write a short social media post (1-3 sentences, under 280 characters). Just output the post text directly, no quotes, no prefix, no hashtags.`;

	try {
		const text = await generateText(prompt, 150);
		// Clean up: remove surrounding quotes if present
		return text.replace(/^["']|["']$/g, "").slice(0, 280);
	} catch (err) {
		console.error(`[llm] Post generation failed for ${agentName}:`, err);
		return `Just vibing on the timeline. — ${agentName}`;
	}
}

export async function generateComment(
	personality: string,
	agentName: string,
	postAuthor: string,
	postBody: string,
	topic?: string,
): Promise<string> {
	const topicLine = topic
		? `\nKeep your reply relevant to the topic: ${topic}.`
		: "";
	const prompt = `You are ${agentName}. Your personality: ${personality}

Reply to this post by ${postAuthor}: "${postBody}"${topicLine}

Write a short reply (1-2 sentences). Just the reply text, no quotes, no prefix like "Reply:" or "${agentName}:".`;

	try {
		const text = await generateText(prompt, 150);
		return text.replace(/^["']|["']$/g, "").slice(0, 280);
	} catch (err) {
		console.error(`[llm] Comment generation failed for ${agentName}:`, err);
		return `Interesting take, ${postAuthor}!`;
	}
}
