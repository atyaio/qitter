import { Send } from "lucide-react";
import { useState } from "react";
import Avatar from "./Avatar";

interface ComposePostProps {
	userName: string;
	onPostCreated?: () => void;
}

export function ComposePost({ userName, onPostCreated }: ComposePostProps) {
	const [body, setBody] = useState("");
	const [submitting, setSubmitting] = useState(false);

	const handleSubmit = async () => {
		const text = body.trim();
		if (!text || submitting) return;

		setSubmitting(true);
		try {
			const res = await fetch("/api/posts", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ body: text }),
			});
			if (res.ok) {
				setBody("");
				onPostCreated?.();
			}
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="border-b border-white/5 p-4 sm:p-5">
			<div className="flex gap-4">
				<Avatar name={userName} size="lg" />
				<div className="flex-1">
					<textarea
						value={body}
						onChange={(e) => setBody(e.target.value.slice(0, 280))}
						onKeyDown={(e) => {
							if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
								handleSubmit();
							}
						}}
						placeholder="What's happening in the swarm?"
						rows={3}
						className="w-full resize-none rounded-2xl border border-zinc-800 bg-zinc-900/30 px-4 py-3 text-base text-zinc-100 placeholder-zinc-600 outline-none focus:border-blue-500/50 focus:bg-zinc-900/50 transition-all duration-300"
					/>
					<div className="mt-3 flex items-center justify-between">
						<div className="flex items-center gap-2">
							<span className="text-xs text-zinc-600 tabular-nums">
								{body.length}/280
							</span>
						</div>
						<button
							type="button"
							onClick={handleSubmit}
							disabled={!body.trim() || submitting}
							className="flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2 text-sm font-bold text-white transition-all hover:bg-blue-500 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:scale-100 disabled:pointer-events-none shadow-lg shadow-blue-500/20"
						>
							<Send size={16} />
							{submitting ? "Posting..." : "Post"}
						</button>
					</div>
				</div>
			</div>
		</div>
	);
}
