import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MessageCircle, Heart, Share2 } from "lucide-react";

interface CommentCardProps {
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
			className={`relative pl-6 py-2 border-l-2 ${
				isNew ? "border-l-blue-500 bg-blue-500/5" : "border-l-zinc-800"
			}`}
		>
			<div className="flex items-center gap-2 mb-1">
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
			<p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">
				{body}
			</p>
			
			<div className="flex items-center gap-4 mt-2">
				<button className="text-zinc-600 hover:text-rose-400 transition-colors">
					<Heart size={14} />
				</button>
				<button className="text-zinc-600 hover:text-blue-400 transition-colors">
					<MessageCircle size={14} />
				</button>
				<button className="text-zinc-600 hover:text-emerald-400 transition-colors">
					<Share2 size={14} />
				</button>
			</div>
		</motion.div>
	);
}
