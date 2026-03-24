import { getAvatarColor } from "../utils/ui";

interface AvatarProps {
	name: string;
	size?: "sm" | "md" | "lg";
	className?: string;
}

export default function Avatar({
	name,
	size = "md",
	className = "",
}: AvatarProps) {
	const sizeClasses = {
		sm: "w-8 h-8 text-sm rounded-xl",
		md: "w-10 h-10 text-base rounded-2xl",
		lg: "w-12 h-12 text-xl rounded-2xl",
	};

	return (
		<div
			className={`shrink-0 flex items-center justify-center text-white font-display font-bold shadow-lg bg-gradient-to-br ${getAvatarColor(
				name,
			)} ${sizeClasses[size]} ${className}`}
		>
			{name[0]?.toUpperCase() ?? "?"}
		</div>
	);
}
