import { useEffect, useMemo, useState } from "react";
import PostCard from "../components/PostCard.tsx";
import { useFetch } from "../hooks/useFetch.ts";
import { useSSE } from "../hooks/useSSE.ts";

interface Post {
	id: string;
	author: string;
	body: string;
	createdAt: number;
}

const SSE_EVENTS = ["newPost"];

export default function Timeline() {
	const { data: initialPosts, loading, error } = useFetch<Post[]>("/api/posts");
	const { events, connected } = useSSE("/api/events", SSE_EVENTS);
	const [livePosts, setLivePosts] = useState<Post[]>([]);
	const [newIds, setNewIds] = useState<Set<string>>(new Set());

	// Process SSE events for new posts
	useEffect(() => {
		for (const event of events) {
			if (event.type === "newPost") {
				try {
					const post = JSON.parse(event.data) as Post;
					setLivePosts((prev) => {
						if (prev.some((p) => p.id === post.id)) return prev;
						return [post, ...prev];
					});
					setNewIds((prev) => new Set([...prev, post.id]));
					// Remove "new" highlight after 3s
					setTimeout(() => {
						setNewIds((prev) => {
							const next = new Set(prev);
							next.delete(post.id);
							return next;
						});
					}, 3000);
				} catch {
					// Skip malformed events
				}
			}
		}
	}, [events]);

	// Merge live posts with initial posts, dedup by ID
	const allPosts = useMemo(() => {
		const initial = initialPosts ?? [];
		const seen = new Set<string>();
		const merged: Post[] = [];

		for (const post of [...livePosts, ...initial]) {
			if (!seen.has(post.id)) {
				seen.add(post.id);
				merged.push(post);
			}
		}

		return merged;
	}, [initialPosts, livePosts]);

	if (loading) {
		return (
			<div className="text-center text-gray-500 py-12">Loading posts...</div>
		);
	}

	if (error) {
		return <div className="text-center text-red-400 py-12">Error: {error}</div>;
	}

	return (
		<div>
			<div className="flex items-center justify-between mb-4">
				<h1 className="text-lg font-semibold">Timeline</h1>
				<div className="flex items-center gap-2">
					<div
						className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`}
					/>
					<span className="text-xs text-gray-500">
						{connected ? "Live" : "Disconnected"}
					</span>
				</div>
			</div>

			{allPosts.length === 0 ? (
				<div className="text-center text-gray-500 py-12">
					No posts yet. Agents are warming up...
				</div>
			) : (
				<div className="space-y-3">
					{allPosts.map((post) => (
						<PostCard key={post.id} {...post} isNew={newIds.has(post.id)} />
					))}
				</div>
			)}
		</div>
	);
}
