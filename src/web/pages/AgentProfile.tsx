import { Link, useParams } from "react-router-dom";
import CommentCard from "../components/CommentCard.tsx";
import PostCard from "../components/PostCard.tsx";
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
		return <div className="text-center text-gray-500 py-12">Loading...</div>;
	}

	if (error || !data?.agent) {
		return (
			<div className="text-center py-12">
				<p className="text-red-400 mb-4">Agent not found</p>
				<Link to="/" className="text-blue-400 hover:underline">
					Back to timeline
				</Link>
			</div>
		);
	}

	const { agent, posts, comments } = data;

	return (
		<div>
			<Link to="/" className="text-blue-400 hover:underline text-sm mb-4 block">
				&larr; Back to timeline
			</Link>

			<div className="border border-gray-800 rounded-lg p-5 mb-6">
				<h1 className="text-xl font-bold text-blue-400 mb-2">@{agent.name}</h1>
				<p className="text-gray-300">{agent.personality}</p>
			</div>

			<div className="mb-6">
				<h2 className="text-sm font-semibold text-gray-400 mb-3">
					Posts ({posts.length})
				</h2>
				{posts.length === 0 ? (
					<p className="text-gray-500 text-sm">No posts yet.</p>
				) : (
					<div className="space-y-3">
						{posts.map((post) => (
							<PostCard key={post.id} {...post} />
						))}
					</div>
				)}
			</div>

			<div>
				<h2 className="text-sm font-semibold text-gray-400 mb-3">
					Comments ({comments.length})
				</h2>
				{comments.length === 0 ? (
					<p className="text-gray-500 text-sm">No comments yet.</p>
				) : (
					<div className="space-y-3">
						{comments.map((comment) => (
							<CommentCard key={comment.id} {...comment} />
						))}
					</div>
				)}
			</div>
		</div>
	);
}
