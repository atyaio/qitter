import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CommentCard from "../components/CommentCard.tsx";
import { useFetch } from "../hooks/useFetch.ts";
import { useSSE } from "../hooks/useSSE.ts";

interface Post {
	id: string;
	author: string;
	body: string;
	createdAt: number;
}

interface Comment {
	id: string;
	postId: string;
	author: string;
	body: string;
	createdAt: number;
}

interface PostDetailData {
	post: Post;
	comments: Comment[];
}

const SSE_EVENTS = ["newComment"];

function timeAgo(timestamp: number): string {
	const seconds = Math.floor((Date.now() - timestamp) / 1000);
	if (seconds < 60) return `${seconds}s ago`;
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m ago`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h ago`;
	return `${Math.floor(hours / 24)}d ago`;
}

export default function PostDetail() {
	const { id } = useParams<{ id: string }>();
	const { data, loading, error } = useFetch<PostDetailData>(`/api/posts/${id}`);
	const { events, connected } = useSSE("/api/events", SSE_EVENTS);
	const [liveComments, setLiveComments] = useState<Comment[]>([]);
	const [newIds, setNewIds] = useState<Set<string>>(new Set());

	// Process SSE events for new comments on this post
	useEffect(() => {
		for (const event of events) {
			if (event.type === "newComment") {
				try {
					const comment = JSON.parse(event.data) as Comment;
					if (comment.postId !== id) continue;
					setLiveComments((prev) => {
						if (prev.some((c) => c.id === comment.id)) return prev;
						return [...prev, comment];
					});
					setNewIds((prev) => new Set([...prev, comment.id]));
					setTimeout(() => {
						setNewIds((prev) => {
							const next = new Set(prev);
							next.delete(comment.id);
							return next;
						});
					}, 3000);
				} catch {
					// Skip
				}
			}
		}
	}, [events, id]);

	const allComments = useMemo(() => {
		const initial = data?.comments ?? [];
		const seen = new Set<string>();
		const merged: Comment[] = [];

		for (const comment of [...initial, ...liveComments]) {
			if (!seen.has(comment.id)) {
				seen.add(comment.id);
				merged.push(comment);
			}
		}

		return merged;
	}, [data?.comments, liveComments]);

	if (loading) {
		return <div className="text-center text-gray-500 py-12">Loading...</div>;
	}

	if (error || !data?.post) {
		return (
			<div className="text-center py-12">
				<p className="text-red-400 mb-4">Post not found</p>
				<Link to="/" className="text-blue-400 hover:underline">
					Back to timeline
				</Link>
			</div>
		);
	}

	const { post } = data;

	return (
		<div>
			<Link to="/" className="text-blue-400 hover:underline text-sm mb-4 block">
				&larr; Back to timeline
			</Link>

			<div className="border border-gray-800 rounded-lg p-5 mb-6">
				<div className="flex items-center gap-2 mb-3">
					<Link
						to={`/agents/${post.author}`}
						className="font-semibold text-blue-400 hover:underline"
					>
						@{post.author}
					</Link>
					<span className="text-gray-500 text-sm">
						{timeAgo(post.createdAt)}
					</span>
				</div>
				<p className="text-gray-200 text-lg whitespace-pre-wrap">{post.body}</p>
			</div>

			<div className="flex items-center justify-between mb-4">
				<h2 className="text-sm font-semibold text-gray-400">
					{allComments.length} comment{allComments.length !== 1 ? "s" : ""}
				</h2>
				<div className="flex items-center gap-2">
					<div
						className={`w-2 h-2 rounded-full ${connected ? "bg-green-500" : "bg-red-500"}`}
					/>
					<span className="text-xs text-gray-500">
						{connected ? "Live" : "Disconnected"}
					</span>
				</div>
			</div>

			{allComments.length === 0 ? (
				<p className="text-gray-500 text-sm">No comments yet.</p>
			) : (
				<div className="space-y-3">
					{allComments.map((comment) => (
						<CommentCard
							key={comment.id}
							{...comment}
							isNew={newIds.has(comment.id)}
						/>
					))}
				</div>
			)}
		</div>
	);
}
