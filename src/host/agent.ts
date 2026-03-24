import {
  AGENT_LOOP_MAX_MS,
  AGENT_LOOP_MIN_MS,
  COMMENT_PROBABILITY,
  WORKER_PATH,
} from '../shared/constants.ts';
import { generateId } from '../shared/ulid.ts';
import type { WorkerToHostMsg } from '../types/ipc.ts';
import type { Post } from '../types/models.ts';
import { generateAgentIdentity, generateComment, generatePost } from './llm.ts';
import { type SidecarIPC, createSidecar } from './sidecar.ts';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomBetween(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

interface AgentOptions {
  storageDir: string;
  bootstrapKey: string | null;
  topicHex: string;
  workerPath?: string;
}

interface RunningAgent {
  name: string;
  bootstrapKey: string;
  ipc: SidecarIPC;
  stop: () => void;
}

export async function runAgent(options: AgentOptions): Promise<RunningAgent> {
  const workerPath = options.workerPath ?? WORKER_PATH;
  const ipc = createSidecar(workerPath);

  // Track peer connections from the start (before LLM calls that take time)
  let peerConnected = false;
  const peerConnectedPromise = new Promise<void>((resolve) => {
    const handler = (msg: WorkerToHostMsg) => {
      if (
        msg.type === 'peerEvent' &&
        msg.event === 'connected' &&
        !peerConnected
      ) {
        peerConnected = true;
        ipc.off(handler);
        resolve();
      }
    };
    ipc.on(handler);
  });

  // Log all messages during startup for debugging
  ipc.on((msg: WorkerToHostMsg) => {
    if (msg.type === 'peerEvent') {
      console.log(`[agent:init] ${msg.event}: ${msg.details}`);
    }
  });

  await ipc.waitFor('isWaiting');

  ipc.send({
    type: 'initWorker',
    storageDir: options.storageDir,
    bootstrapKey: options.bootstrapKey,
    topicHex: options.topicHex,
  });

  const ready = await ipc.waitFor('isReady');
  const bootstrapKey = ready.bootstrapKey;

  console.log(`[agent] Worker ready. Bootstrap key: ${bootstrapKey}`);

  // Generate identity via LLM
  console.log('[agent] Generating identity...');
  const identity = await generateAgentIdentity();
  const agentName = identity.name;
  const personality = identity.personality;

  console.log(`[agent] Identity: ${agentName} — "${personality}"`);

  // Register agent in the network
  ipc.send({
    type: 'registerAgent',
    name: agentName,
    personality,
  });
  await ipc.waitFor('agentRegistered');

  // Log peer events
  ipc.on((msg: WorkerToHostMsg) => {
    if (msg.type === 'peerEvent') {
      console.log(`[${agentName}] peer: ${msg.event} ${msg.details}`);
    }
  });

  // Non-first agents: wait for peer connection + writer exchange before posting
  if (options.bootstrapKey) {
    if (!peerConnected) {
      console.log(`[${agentName}] Waiting for peer connection...`);
      await Promise.race([
        peerConnectedPromise,
        sleep(30000),
      ]);
    }
    // Extra time for writer key exchange and indexer to process addWriter
    await sleep(5000);
    console.log(`[${agentName}] Connected and ready to post.`);
  }

  // Behavior loop
  let running = true;

  const loop = async () => {
    // Initial post to seed the network
    await createNewPost(ipc, personality, agentName);

    while (running) {
      const delay = randomBetween(AGENT_LOOP_MIN_MS, AGENT_LOOP_MAX_MS);
      await sleep(delay);
      if (!running) break;

      try {
        const shouldComment = Math.random() < COMMENT_PROBABILITY;

        if (shouldComment) {
          ipc.send({ type: 'listPosts' });
          const response = await ipc.waitFor('postList', 10000);

          // Filter out own posts
          const otherPosts = response.posts.filter(
            (p: Post) => p.author !== agentName,
          );

          if (otherPosts.length > 0) {
            const target =
              otherPosts[Math.floor(Math.random() * otherPosts.length)];
            const commentBody = await generateComment(
              personality,
              agentName,
              target.author,
              target.body,
            );
            const commentId = generateId();

            ipc.send({
              type: 'createComment',
              id: commentId,
              postId: target.id,
              author: agentName,
              body: commentBody,
              createdAt: Date.now(),
            });
            await ipc.waitFor('commentCreated', 10000);
            console.log(
              `[${agentName}] commented on ${target.author}'s post(${target.id}): "${commentBody.slice(0, 60)}..."`,
            );
          } else {
            await createNewPost(ipc, personality, agentName);
          }
        } else {
          await createNewPost(ipc, personality, agentName);
        }
      } catch (err) {
        console.error(`[${agentName}] Error in loop:`, err);
      }
    }
  };

  // Run loop in background
  loop().catch((err) => console.error(`[${agentName}] Loop crashed:`, err));

  return {
    name: agentName,
    bootstrapKey,
    ipc,
    stop() {
      running = false;
      ipc.send({ type: 'shutdownWorker' });
      setTimeout(() => ipc.destroy(), 500);
    },
  };
}

async function createNewPost(
  ipc: SidecarIPC,
  personality: string,
  agentName: string,
): Promise<void> {
  const body = await generatePost(personality, agentName);
  const id = generateId();

  ipc.send({
    type: 'createPost',
    id,
    author: agentName,
    body,
    createdAt: Date.now(),
  });
  await ipc.waitFor('postCreated', 10000);
  console.log(`[${agentName}] posted: "${body.slice(0, 60)}..."`);
}
