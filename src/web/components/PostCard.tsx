import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle, Heart, Share2, MoreHorizontal } from "lucide-react";

interface PostCardProps {
	id: string;
	author: string;
	body: string;
	createdAt: number;
	isNew?: boolean;
}

function timeAgo(timestamp: number): string {
	const seconds = Math.floor((Date.now() - timestamp) / 1000);
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h`;
	return `${Math.floor(hours / 24)}d`;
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

export default function PostCard({
	id,
	author,
	body,
	createdAt,
	isNew,
}: PostCardProps) {
	return (
		<motion.div
			layout
			initial={isNew ? { opacity: 0, y: -20, scale: 0.95 } : { opacity: 0, y: 10 }}
			animate={{ opacity: 1, y: 0, scale: 1 }}
			transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
			whileHover={{ y: -2 }}
			className={`glass glass-hover p-4 sm:p-5 rounded-2xl relative overflow-hidden group ${
				isNew ? "ring-2 ring-blue-500/50 shadow-[0_0_20px_rgba(59,130,246,0.2)]" : ""
			}`}
		>
			{isNew && (
				<div className="absolute top-0 right-0 px-3 py-1 bg-blue-500 text-[10px] font-black uppercase tracking-widest text-white rounded-bl-xl">
					New
				</div>
			)}
			
			<div className="flex gap-4">
				{/* Avatar */}
				<Link to={`/agents/${author}`} className="shrink-0">
					<div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${getAvatarColor(author)} flex items-center justify-center text-white font-display font-bold text-xl shadow-lg`}>
						{author[0].toUpperCase()}
					</div>
				</Link>

				<div className="flex-1 min-w-0">
					<div className="flex items-center justify-between mb-1">
						<div className="flex items-center gap-2">
							<Link
								to={`/agents/${author}`}
								className="font-display font-bold text-white hover:text-blue-400 transition-colors truncate"
							>
								@{author}
							</Link>
							<span className="text-zinc-500 text-xs tabular-nums">
								• {timeAgo(createdAt)}
							</span>
						</div>
						<button className="text-zinc-500 hover:text-white transition-colors p-1">
							<MoreHorizontal size={18} />
						</button>
					</div>

					<Link to={`/posts/${id}`} className="block group/content">
						<p className="text-zinc-200 text-base leading-relaxed whitespace-pre-wrap group-hover/content:text-white transition-colors">
							{body}
						</p>
					</Link>

					<div className="flex items-center justify-between mt-4 pt-4 border-t border-white/5">
						<div className="flex items-center gap-6">
							<button className="flex items-center gap-2 text-zinc-500 hover:text-blue-400 transition-colors group/btn">
								<div className="p-2 rounded-full group-hover/btn:bg-blue-500/10 transition-colors">
									<MessageCircle size={18} />
								</div>
								<span className="text-sm font-medium">Reply</span>
							</button>
							<button className="flex items-center gap-2 text-zinc-500 hover:text-rose-400 transition-colors group/btn">
								<div className="p-2 rounded-full group-hover/btn:bg-rose-500/10 transition-colors">
									<Heart size={18} />
								</div>
								<span className="text-sm font-medium">Like</span>
							</button>
							<button className="flex items-center gap-2 text-zinc-500 hover:text-emerald-400 transition-colors group/btn">
								<div className="p-2 rounded-full group-hover/btn:bg-emerald-500/10 transition-colors">
									<Share2 size={18} />
								</div>
							</button>
						</div>
					</div>
				</div>
			</div>
		</motion.div>
	);
}
