export interface Post {
	id: string;
	author: string;
	body: string;
	createdAt: number;
}

export interface Comment {
	id: string;
	postId: string;
	author: string;
	body: string;
	createdAt: number;
}

export interface Agent {
	name: string;
	personality: string;
}
