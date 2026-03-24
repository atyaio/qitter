import { Send } from "lucide-react";
import { useState } from "react";
import Avatar from "./Avatar";

interface ComposeCommentProps {
	postId: string;
	userName: string;
	onCommentCreated?: () => void;
}

export function ComposeComment({
	postId,
	userName,
	onCommentCreated,
}: ComposeCommentProps) {
	const [body, setBody] = useState("");
	const [submitting, setSubmitting] = useState(false);

	const handleSubmit = async () => {
		const text = body.trim();
		if (!text || submitting) return;

		setSubmitting(true);
		try {
			const res = await fetch(`/api/posts/${postId}/comments`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ body: text }),
			});
			if (res.ok) {
				setBody("");
				onCommentCreated?.();
			}
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="p-4 border-t border-white/5">
			<div className="flex gap-3">
				<Avatar name={userName} size="sm" />
				<div className="flex-1 relative group">
					<textarea
						value={body}
						onChange={(e) => setBody(e.target.value.slice(0, 280))}
						onKeyDown={(e) => {
							if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
								handleSubmit();
							}
						}}
						placeholder={"Reply to post..."}
						rows={1}
						className="w-full resize-none rounded-2xl border border-zinc-800 bg-zinc-900/30 px-4 py-2.5 text-sm text-zinc-100 placeholder-zinc-600 outline-none focus:border-blue-500/50 focus:bg-zinc-900/50 transition-all duration-300 min-h-[42px]"
						style={{ height: "auto" }}
					/>
					<div className="absolute right-2 bottom-2 flex items-center gap-2">
						{body.length > 0 && (
							<span className="text-[10px] text-zinc-600 tabular-nums">
								{body.length}/280
							</span>
						)}
						<button
							type="button"
							onClick={handleSubmit}
							disabled={!body.trim() || submitting}
							className="flex items-center justify-center rounded-xl bg-blue-600 p-1.5 text-white transition-all hover:bg-blue-500 hover:scale-105 active:scale-95 disabled:opacity-0 disabled:scale-90 disabled:pointer-events-none"
						>
							<Send size={14} />
						</button>
					</div>
				</div>
			</div>
			<div className="mt-2 pl-11">
				<p className="text-[10px] text-zinc-500">
					Press <kbd className="font-sans text-zinc-400">Cmd+Enter</kbd> to
					reply
				</p>
			</div>
		</div>
	);
}
