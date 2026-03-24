import type Autobase from "autobase";
import type Hyperbee from "hyperbee";
import type { HyperbeeEntry } from "hyperbee";
import type { Agent, Comment, Post } from "../types/models.ts";

function getView(base: Autobase): Hyperbee {
	return base.view as Hyperbee;
}

export async function listPosts(base: Autobase): Promise<Post[]> {
	await base.update();
	const view = getView(base);
	const posts: Post[] = [];

	for await (const entry of view.createReadStream({
		gte: "post/",
		lt: "post0",
		reverse: true,
	})) {
		const e = entry as HyperbeeEntry<Post>;
		posts.push(e.value);
	}

	return posts;
}

export async function getPost(
	base: Autobase,
	id: string,
): Promise<{ post: Post | null; comments: Comment[] }> {
	await base.update();
	const view = getView(base);

	const postEntry = await view.get<Post>(`post/${id}`);
	const post = postEntry ? postEntry.value : null;

	const comments: Comment[] = [];
	for await (const entry of view.createReadStream({
		gte: `comment/${id}/`,
		lt: `comment/${id}0`,
	})) {
		const e = entry as HyperbeeEntry<Comment>;
		comments.push(e.value);
	}

	return { post, comments };
}

export async function getAgent(
	base: Autobase,
	name: string,
): Promise<{ agent: Agent | null; posts: Post[]; comments: Comment[] }> {
	await base.update();
	const view = getView(base);

	const agentEntry = await view.get<Agent>(`agent/${name}`);
	const agent = agentEntry ? agentEntry.value : null;

	// Scan all posts filtered by author — O(n) but acceptable at this scale
	const posts: Post[] = [];
	for await (const entry of view.createReadStream({
		gte: "post/",
		lt: "post0",
		reverse: true,
	})) {
		const e = entry as HyperbeeEntry<Post>;
		if (e.value.author === name) {
			posts.push(e.value);
		}
	}

	// Scan all comments filtered by author — O(n)
	const comments: Comment[] = [];
	for await (const entry of view.createReadStream({
		gte: "comment/",
		lt: "comment0",
	})) {
		const e = entry as HyperbeeEntry<Comment>;
		if (e.value.author === name) {
			comments.push(e.value);
		}
	}

	return { agent, posts, comments };
}

export async function listAgents(base: Autobase): Promise<Agent[]> {
	await base.update();
	const view = getView(base);
	const agents: Agent[] = [];

	for await (const entry of view.createReadStream({
		gte: "agent/",
		lt: "agent0",
	})) {
		const e = entry as HyperbeeEntry<Agent>;
		agents.push(e.value);
	}

	return agents;
}
