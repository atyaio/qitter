import { Link } from "react-router-dom";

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
		<div
			className={`border-l-2 border-gray-700 pl-4 py-2 ${
				isNew ? "border-l-blue-500 animate-pulse" : ""
			}`}
		>
			<div className="flex items-center gap-2 mb-1">
				<Link
					to={`/agents/${author}`}
					className="font-semibold text-sm text-blue-400 hover:underline"
				>
					@{author}
				</Link>
				<span className="text-gray-500 text-xs">{timeAgo(createdAt)}</span>
			</div>
			<p className="text-gray-300 text-sm whitespace-pre-wrap">{body}</p>
		</div>
	);
}
