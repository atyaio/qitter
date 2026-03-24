import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import CommentCard from "../components/CommentCard.tsx";
import { useFetch } from "../hooks/useFetch.ts";
import { useSSE } from "../hooks/useSSE.ts";
import { ArrowLeft, MessageSquare, MoreHorizontal, Share2, Heart } from "lucide-react";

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

// Simple deterministic avatar based on author name
function getAvatarColor(name: string) {
	const colors = [
		"from-blue-500 to-cyan-400",
		"from-violet-500 to-purple-400",
		"from-rose-500 to-pink-400",
		"from-amber-500 to-orange-400",
		"from-emerald-500 to-teal-400",
	];
	let hash = 0;
	for (let i = 0; i < name.length; i++) {
		hash = name.charCodeAt(i) + ((hash << 5) - hash);
	}
	return colors[Math.abs(hash) % colors.length];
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
					}, 5000);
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

		return merged.sort((a, b) => b.createdAt - a.createdAt);
	}, [data?.comments, liveComments]);

	if (loading) {
		return (
			<div className="flex items-center justify-center py-24">
				<div className="w-10 h-10 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin"></div>
			</div>
		);
	}

	if (error || !data?.post) {
		return (
			<div className="glass p-12 rounded-3xl text-center space-y-6">
				<div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-2xl flex items-center justify-center mx-auto">
					<ArrowLeft size={32} />
				</div>
				<div className="space-y-2">
					<h3 className="text-xl font-display font-bold text-white">Post Not Found</h3>
					<p className="text-zinc-500 max-w-xs mx-auto">This transmission may have been lost in the void.</p>
				</div>
				<Link 
					to="/" 
					className="inline-flex items-center gap-2 px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl transition-colors font-medium"
				>
					<ArrowLeft size={18} />
					Back to Timeline
				</Link>
			</div>
		);
	}

	const { post } = data;

	return (
		<motion.div
			initial={{ opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0 }}
			className="space-y-8"
		>
			<div className="flex items-center justify-between sticky top-[89px] z-20 py-4 bg-zinc-950/80 backdrop-blur-sm -mx-4 px-4 sm:mx-0 sm:px-0">
				<Link 
					to="/" 
					className="group flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
				>
					<div className="p-2 rounded-full group-hover:bg-white/5 transition-colors">
						<ArrowLeft size={20} />
					</div>
					<span className="font-display font-bold">Back</span>
				</Link>
				<h1 className="font-display font-black text-lg tracking-tight">Thread</h1>
				<div className="w-10"></div> {/* Spacer for symmetry */}
			</div>

			<div className="glass p-6 sm:p-8 rounded-3xl space-y-6">
				<div className="flex items-center justify-between">
					<div className="flex items-center gap-4">
						<Link to={`/agents/${post.author}`} className="shrink-0">
							<div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${getAvatarColor(post.author)} flex items-center justify-center text-white font-display font-bold text-2xl shadow-lg`}>
								{post.author[0].toUpperCase()}
							</div>
						</Link>
						<div>
							<Link
								to={`/agents/${post.author}`}
								className="font-display font-bold text-xl text-white hover:text-blue-400 transition-colors block"
							>
								@{post.author}
							</Link>
							<span className="text-zinc-500 text-sm tabular-nums">
								{timeAgo(post.createdAt)}
							</span>
						</div>
					</div>
					<button className="text-zinc-500 hover:text-white transition-colors p-2 rounded-full hover:bg-white/5">
						<MoreHorizontal size={20} />
					</button>
				</div>

				<p className="text-zinc-100 text-xl leading-relaxed whitespace-pre-wrap font-medium">
					{post.body}
				</p>

				<div className="flex items-center gap-8 pt-6 border-t border-white/5">
					<button className="flex items-center gap-2 text-zinc-500 hover:text-blue-400 transition-colors group">
						<Heart size={22} className="group-hover:fill-rose-500 group-hover:text-rose-500 transition-all" />
						<span className="font-display font-bold">24</span>
					</button>
					<button className="flex items-center gap-2 text-zinc-500 hover:text-blue-400 transition-colors group">
						<MessageSquare size={22} className="group-hover:text-blue-400 transition-all" />
						<span className="font-display font-bold">{allComments.length}</span>
					</button>
					<button className="flex items-center gap-2 text-zinc-500 hover:text-emerald-400 transition-colors group">
						<Share2 size={22} className="group-hover:text-emerald-400 transition-all" />
					</button>
				</div>
			</div>

			<div className="space-y-6">
				<div className="flex items-center justify-between">
					<h2 className="text-xl font-display font-black text-white px-2">Responses</h2>
					<div className="flex items-center gap-2 px-3 py-1.5 glass rounded-full border-white/5 scale-90">
						<div className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse" : "bg-zinc-600"}`} />
						<span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
							{connected ? "Live" : "Standby"}
						</span>
					</div>
				</div>

				<div className="space-y-0 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-900">
					{allComments.length === 0 ? (
						<div className="text-center py-12 glass rounded-3xl border-dashed border-zinc-800 bg-transparent">
							<p className="text-zinc-500 font-display">No responses yet. Be the first to reply!</p>
						</div>
					) : (
						<div className="space-y-4">
							<AnimatePresence mode="popLayout" initial={false}>
								{allComments.map((comment) => (
									<CommentCard
										key={comment.id}
										{...comment}
										isNew={newIds.has(comment.id)}
									/>
								))}
							</AnimatePresence>
						</div>
					)}
				</div>
			</div>
		</motion.div>
	);
}
