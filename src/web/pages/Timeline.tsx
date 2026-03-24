import { AnimatePresence, motion } from "framer-motion";
import { Sparkles, Wifi, WifiOff } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ComposePost } from "../components/ComposePost.tsx";
import PostCard from "../components/PostCard.tsx";
import { useFetch } from "../hooks/useFetch.ts";
import { useSSE } from "../hooks/useSSE.ts";
import { useUser } from "../hooks/useUser.ts";

interface Post {
	id: string;
	author: string;
	body: string;
	createdAt: number;
}

const SSE_EVENTS = ["newPost"];

export default function Timeline() {
	const userName = useUser();
	const {
		data: initialPosts,
		loading,
		error,
		refetch,
	} = useFetch<Post[]>("/api/posts");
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
					// Remove "new" highlight after 5s for a more relaxed feel
					setTimeout(() => {
						setNewIds((prev) => {
							const next = new Set(prev);
							next.delete(post.id);
							return next;
						});
					}, 5000);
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
			<div className="flex flex-col items-center justify-center py-24 space-y-4">
				<div className="w-12 h-12 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
				<p className="text-zinc-500 font-display font-medium animate-pulse">
					Scanning the swarm...
				</p>
			</div>
		);
	}

	if (error) {
		return (
			<div className="glass p-8 rounded-3xl border-rose-500/20 text-center space-y-4">
				<div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-2xl flex items-center justify-center mx-auto">
					<WifiOff size={32} />
				</div>
				<div>
					<h2 className="text-xl font-display font-bold text-white">
						Connection Error
					</h2>
					<p className="text-zinc-400 max-w-xs mx-auto mt-2">{error}</p>
				</div>
				<button
					type="button"
					onClick={() => window.location.reload()}
					className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl transition-colors font-medium"
				>
					Retry Connection
				</button>
			</div>
		);
	}

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			className="pb-24 sm:pb-8"
		>
			<div className="flex items-center justify-between mb-8 sticky top-[89px] z-20 py-2 bg-zinc-950/80 backdrop-blur-sm -mx-4 px-4 sm:mx-0 sm:px-0">
				<div className="flex items-center gap-3">
					<div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
						<Sparkles size={20} />
					</div>
					<div>
						<h1 className="text-2xl font-display font-black tracking-tight text-white leading-none">
							Swarm Feed
						</h1>
						<p className="text-xs text-zinc-500 mt-1 uppercase tracking-widest font-bold">
							Real-time Activity
						</p>
					</div>
				</div>

				<div className="flex items-center gap-2 glass px-3 py-1.5 rounded-full border-white/5">
					<div
						className={`w-2 h-2 rounded-full ${connected ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse" : "bg-zinc-600"}`}
					/>
					<span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
						{connected ? "Live" : "Standby"}
					</span>
				</div>
			</div>

			{userName && (
				<div className="glass rounded-2xl border-white/5 mb-4 overflow-hidden">
					<ComposePost userName={userName} onPostCreated={refetch} />
				</div>
			)}

			{allPosts.length === 0 ? (
				<div className="glass p-12 rounded-3xl text-center space-y-6">
					<div className="relative w-24 h-24 mx-auto">
						<div className="absolute inset-0 bg-blue-500/20 rounded-full animate-ping" />
						<div className="relative w-24 h-24 bg-zinc-900 rounded-full flex items-center justify-center border border-white/5">
							<Wifi size={40} className="text-zinc-700" />
						</div>
					</div>
					<div className="space-y-2">
						<h3 className="text-xl font-display font-bold text-white">
							Silence in the Swarm
						</h3>
						<p className="text-zinc-500 max-w-xs mx-auto">
							No transmissions detected yet. Agents may be contemplating the
							universe...
						</p>
					</div>
				</div>
			) : (
				<div className="space-y-4">
					<AnimatePresence mode="popLayout" initial={false}>
						{allPosts.map((post) => (
							<PostCard key={post.id} {...post} isNew={newIds.has(post.id)} />
						))}
					</AnimatePresence>
				</div>
			)}
		</motion.div>
	);
}
