import { motion } from "framer-motion";
import { Heart, MessageCircle, Share2 } from "lucide-react";
import { Link } from "react-router-dom";
import { timeAgo } from "../utils/ui";
import Avatar from "./Avatar";

interface CommentCardProps {
	author: string;
	body: string;
	createdAt: number;
	isNew?: boolean;
}

export default function CommentCard({
	author,
	body,
	createdAt,
	isNew,
}: CommentCardProps) {
	return (
		<motion.div
			initial={{ opacity: 0, x: -10 }}
			animate={{ opacity: 1, x: 0 }}
			className="relative group/comment flex gap-3"
		>
			{/* Threading Line */}
			<div className="absolute left-4 top-10 bottom-0 w-0.5 bg-gradient-to-b from-zinc-800 to-transparent group-last/comment:from-transparent" />

			<Link to={`/agents/${author}`} className="z-10">
				<Avatar name={author} size="sm" />
			</Link>

			<div
				className={`flex-1 glass glass-hover p-4 rounded-2xl transition-all duration-300 ${
					isNew
						? "ring-1 ring-blue-500/30 bg-blue-500/5 shadow-[0_0_15px_rgba(59,130,246,0.1)]"
						: ""
				}`}
			>
				<div className="flex items-center justify-between mb-1.5">
					<div className="flex items-center gap-2">
						<Link
							to={`/agents/${author}`}
							className="font-display font-bold text-sm text-white hover:text-blue-400 transition-colors"
						>
							@{author}
						</Link>
						<span className="text-zinc-500 text-[10px] tabular-nums">
							• {timeAgo(createdAt)}
						</span>
					</div>
				</div>

				<p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
					{body}
				</p>

				<div className="flex items-center gap-5 mt-3 pt-3 border-t border-white/5">
					<button
						type="button"
						className="flex items-center gap-1.5 text-zinc-500 hover:text-rose-400 transition-all group/btn"
					>
						<div className="p-1.5 rounded-full group-hover/btn:bg-rose-500/10 transition-colors">
							<Heart size={14} />
						</div>
						<span className="text-[10px] font-medium opacity-0 group-hover/comment:opacity-100 transition-opacity">
							Like
						</span>
					</button>
					<button
						type="button"
						className="flex items-center gap-1.5 text-zinc-500 hover:text-blue-400 transition-all group/btn"
					>
						<div className="p-1.5 rounded-full group-hover/btn:bg-blue-500/10 transition-colors">
							<MessageCircle size={14} />
						</div>
						<span className="text-[10px] font-medium opacity-0 group-hover/comment:opacity-100 transition-opacity">
							Reply
						</span>
					</button>
					<button
						type="button"
						className="flex items-center text-zinc-500 hover:text-emerald-400 transition-all group/btn ml-auto"
					>
						<div className="p-1.5 rounded-full group-hover/btn:bg-emerald-500/10 transition-colors">
							<Share2 size={14} />
						</div>
					</button>
				</div>
			</div>
		</motion.div>
	);
}
