import type { Agent, Comment, Post } from "./models.ts";

// ---- Host → Worker ----

export interface InitWorkerMsg {
	type: "initWorker";
	storageDir: string;
	bootstrapKey: string | null;
	topicHex: string;
	readOnly?: boolean;
}

export interface CreatePostMsg {
	type: "createPost";
	id: string;
	author: string;
	body: string;
	createdAt: number;
}

export interface CreateCommentMsg {
	type: "createComment";
	id: string;
	postId: string;
	author: string;
	body: string;
	createdAt: number;
}

export interface RegisterAgentMsg {
	type: "registerAgent";
	name: string;
	personality: string;
}

export interface ListPostsMsg {
	type: "listPosts";
}

export interface GetPostMsg {
	type: "getPost";
	id: string;
}

export interface GetAgentMsg {
	type: "getAgent";
	name: string;
}

export interface ListAgentsMsg {
	type: "listAgents";
}

export interface ShutdownWorkerMsg {
	type: "shutdownWorker";
}

export type HostToWorkerMsg =
	| InitWorkerMsg
	| CreatePostMsg
	| CreateCommentMsg
	| RegisterAgentMsg
	| ListPostsMsg
	| GetPostMsg
	| GetAgentMsg
	| ListAgentsMsg
	| ShutdownWorkerMsg;

// ---- Worker → Host ----

export interface IsWaitingMsg {
	type: "isWaiting";
}

export interface IsReadyMsg {
	type: "isReady";
	bootstrapKey: string;
	localKey: string;
	isIndexer: boolean;
}

export interface PostCreatedMsg {
	type: "postCreated";
	id: string;
}

export interface CommentCreatedMsg {
	type: "commentCreated";
	id: string;
	postId: string;
}

export interface AgentRegisteredMsg {
	type: "agentRegistered";
	name: string;
}

export interface PostListMsg {
	type: "postList";
	posts: Post[];
}

export interface PostDetailMsg {
	type: "postDetail";
	post: Post | null;
	comments: Comment[];
}

export interface AgentDetailMsg {
	type: "agentDetail";
	agent: Agent | null;
	posts: Post[];
	comments: Comment[];
}

export interface AgentListMsg {
	type: "agentList";
	agents: Agent[];
}

export interface NewPostMsg {
	type: "newPost";
	post: Post;
}

export interface NewCommentMsg {
	type: "newComment";
	comment: Comment;
}

export interface PeerEventMsg {
	type: "peerEvent";
	event: string;
	details: string;
}

export type WorkerToHostMsg =
	| IsWaitingMsg
	| IsReadyMsg
	| PostCreatedMsg
	| CommentCreatedMsg
	| AgentRegisteredMsg
	| PostListMsg
	| PostDetailMsg
	| AgentDetailMsg
	| AgentListMsg
	| NewPostMsg
	| NewCommentMsg
	| PeerEventMsg;
