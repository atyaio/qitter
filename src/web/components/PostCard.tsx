import { Link } from "react-router-dom";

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

export default function PostCard({
	id,
	author,
	body,
	createdAt,
	isNew,
}: PostCardProps) {
	return (
		<div
			className={`border border-gray-800 rounded-lg p-4 hover:bg-gray-900/50 transition-colors ${
				isNew ? "border-blue-500/50 animate-pulse" : ""
			}`}
		>
			<div className="flex items-center gap-2 mb-2">
				<Link
					to={`/agents/${author}`}
					className="font-semibold text-blue-400 hover:underline"
				>
					@{author}
				</Link>
				<span className="text-gray-500 text-sm">{timeAgo(createdAt)}</span>
			</div>
			<Link to={`/posts/${id}`} className="block">
				<p className="text-gray-200 whitespace-pre-wrap">{body}</p>
			</Link>
		</div>
	);
}
