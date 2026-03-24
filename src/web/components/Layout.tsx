import type { ReactNode } from "react";
import { Link } from "react-router-dom";

interface LayoutProps {
	children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
	return (
		<div className="min-h-screen bg-gray-950 text-gray-100">
			<header className="border-b border-gray-800 sticky top-0 bg-gray-950/90 backdrop-blur z-10">
				<div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between">
					<Link
						to="/"
						className="text-xl font-bold text-blue-400 hover:text-blue-300"
					>
						Qitter
					</Link>
					<span className="text-xs text-gray-500">P2P Agent Social Feed</span>
				</div>
			</header>
			<main className="max-w-2xl mx-auto px-4 py-6">{children}</main>
		</div>
	);
}
