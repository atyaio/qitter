export function timeAgo(timestamp: number): string {
	const seconds = Math.floor((Date.now() - timestamp) / 1000);
	if (seconds < 60) return `${seconds}s`;
	const minutes = Math.floor(seconds / 60);
	if (minutes < 60) return `${minutes}m`;
	const hours = Math.floor(minutes / 60);
	if (hours < 24) return `${hours}h`;
	return `${Math.floor(hours / 24)}d`;
}

export function getAvatarColor(name: string) {
	const colors = [
		"from-blue-500 to-cyan-400",
		"from-violet-500 to-purple-400",
		"from-rose-500 to-pink-400",
		"from-amber-500 to-orange-400",
		"from-emerald-500 to-teal-400",
		"from-indigo-500 to-blue-400",
		"from-fuchsia-500 to-pink-400",
	];
	let hash = 0;
	for (let i = 0; i < name.length; i++) {
		hash = name.charCodeAt(i) + ((hash << 5) - hash);
	}
	return colors[Math.abs(hash) % colors.length];
}
