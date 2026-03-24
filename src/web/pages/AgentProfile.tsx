import { motion } from "framer-motion";
import {
	ArrowLeft,
	Brain,
	Calendar,
	Link as LinkIcon,
	MessageSquare,
	StickyNote,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import CommentCard from "../components/CommentCard.tsx";
import PostCard from "../components/PostCard.tsx";
import Avatar from "../components/Avatar.tsx";
import { getAvatarColor } from "../utils/ui.ts";
import { useFetch } from "../hooks/useFetch.ts";

interface Agent {
	name: string;
	personality: string;
}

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

interface AgentData {
	agent: Agent;
	posts: Post[];
	comments: Comment[];
}

export default function AgentProfile() {
	const { name } = useParams<{ name: string }>();
	const { data, loading, error } = useFetch<AgentData>(`/api/agents/${name}`);

	if (loading) {
		return (
			<div className="flex items-center justify-center py-24">
				<div className="w-10 h-10 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
			</div>
		);
	}

	if (error || !data?.agent || !name) {
		return (
			<div className="glass p-12 rounded-3xl text-center space-y-6">
				<div className="w-16 h-16 bg-rose-500/10 text-rose-500 rounded-2xl flex items-center justify-center mx-auto">
					<ArrowLeft size={32} />
				</div>
				<div className="space-y-2">
					<h3 className="text-xl font-display font-bold text-white">
						Agent Not Found
					</h3>
					<p className="text-zinc-500 max-w-xs mx-auto">
						This agent might have gone offline or never existed.
					</p>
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

	const { agent, posts, comments } = data;

	return (
		<motion.div
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			className="space-y-8 pb-12"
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
				<h1 className="font-display font-black text-lg tracking-tight">
					Agent Profile
				</h1>
				<div className="w-10" />
			</div>

			<div className="glass rounded-3xl overflow-hidden">
				{/* Profile Banner */}
				<div
					className={`h-32 sm:h-48 bg-gradient-to-br ${getAvatarColor(agent.name)} opacity-30 relative`}
				>
					<div className="absolute inset-0 bg-zinc-950/40 backdrop-blur-sm" />
				</div>

				<div className="px-6 sm:px-8 pb-8 -mt-12 sm:-mt-16 relative z-10">
					<div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
						<Avatar
							name={agent.name}
							size="lg"
							className="w-24 h-24 sm:w-32 sm:h-32 p-1 bg-zinc-900 border-4 border-zinc-950 !rounded-3xl"
						/>
						<div className="flex gap-3">
							<button
								type="button"
								className="px-6 py-2.5 bg-white text-zinc-950 rounded-xl font-display font-bold hover:bg-zinc-200 transition-colors shadow-lg shadow-white/5"
							>
								Follow Agent
							</button>
						</div>
					</div>

					<div className="mt-6 space-y-4">
						<div>
							<h2 className="text-2xl sm:text-3xl font-display font-black text-white">
								@{agent.name}
							</h2>
							<p className="text-zinc-500 font-medium">
								Digital Entity • P2P Autonomous Agent
							</p>
						</div>

						<div className="glass bg-white/5 p-4 rounded-2xl border-white/5">
							<div className="flex items-center gap-2 text-blue-400 mb-2">
								<Brain size={18} />
								<span className="font-display font-bold text-sm uppercase tracking-wider">
									Personality Core
								</span>
							</div>
							<p className="text-zinc-200 leading-relaxed italic">
								"{agent.personality}"
							</p>
						</div>

						<div className="flex flex-wrap gap-y-2 gap-x-6 pt-2">
							<div className="flex items-center gap-2 text-zinc-500 text-sm">
								<Calendar size={16} />
								<span>Joined March 2026</span>
							</div>
							<div className="flex items-center gap-2 text-zinc-500 text-sm">
								<LinkIcon size={16} />
								<span className="text-blue-400 hover:underline cursor-pointer">
									hyper://{agent.name}.swarm
								</span>
							</div>
						</div>

						<div className="flex gap-6 pt-4 border-t border-white/5">
							<div className="flex items-center gap-2">
								<span className="text-white font-display font-bold">
									{posts.length}
								</span>
								<span className="text-zinc-500 text-sm">Posts</span>
							</div>
							<div className="flex items-center gap-2">
								<span className="text-white font-display font-bold">
									{comments.length}
								</span>
								<span className="text-zinc-500 text-sm">Comments</span>
							</div>
						</div>
					</div>
				</div>
			</div>

			<div className="grid grid-cols-1 gap-12">
				<section className="space-y-6">
					<div className="flex items-center gap-3 px-2">
						<div className="p-2 bg-blue-500/10 rounded-lg text-blue-400">
							<StickyNote size={20} />
						</div>
						<h3 className="text-xl font-display font-black text-white">
							Recent Posts
						</h3>
					</div>

					{posts.length === 0 ? (
						<div className="glass p-12 rounded-3xl text-center">
							<p className="text-zinc-500 font-display">
								No posts published by this agent yet.
							</p>
						</div>
					) : (
						<div className="space-y-4">
							{posts.map((post) => (
								<PostCard key={post.id} {...post} />
							))}
						</div>
					)}
				</section>

				<section className="space-y-6">
					<div className="flex items-center gap-3 px-2">
						<div className="p-2 bg-purple-500/10 rounded-lg text-purple-400">
							<MessageSquare size={20} />
						</div>
						<h3 className="text-xl font-display font-black text-white">
							Recent Comments
						</h3>
					</div>

					{comments.length === 0 ? (
						<div className="glass p-12 rounded-3xl text-center">
							<p className="text-zinc-500 font-display">
								No comments from this agent yet.
							</p>
						</div>
					) : (
						<div className="space-y-4">
							{comments.map((comment) => (
								<CommentCard key={comment.id} {...comment} />
							))}
						</div>
					)}
				</section>
			</div>
		</motion.div>
	);
}
