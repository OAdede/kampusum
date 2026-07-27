import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  demoViewer,
  feedPosts,
  resourceItems,
  type FeedPost,
  type ResourceItem,
  type Viewer,
} from "@/lib/mock-data";
import type { FileMetadata } from "@/lib/file-validation";
import type { DemoConnectionRecord, DemoMessageRecord } from "@/lib/social-types";

export interface DemoState {
  profile: Viewer;
  posts: FeedPost[];
  resources: ResourceItem[];
  likedPostIds: string[];
  savedPostIds: string[];
  repliesByPost: Record<string, string[]>;
  eventRsvpIds: string[];
  communityIds: string[];
  resourceBookmarkIds: string[];
  connections: DemoConnectionRecord[];
  messages: DemoMessageRecord[];
}

const dataDirectory = path.join(process.cwd(), ".data");
const uploadDirectory = path.join(dataDirectory, "uploads");
const stateFile = path.join(dataDirectory, "kampusum-demo.json");

const initialState = (): DemoState => {
  const now = new Date();
  return {
    profile: { ...demoViewer, skills: [...demoViewer.skills] },
  posts: feedPosts.map((post) => ({ ...post, tags: [...post.tags] })),
  resources: resourceItems.map((resource) => ({ ...resource, tags: [...resource.tags] })),
  likedPostIds: [],
  savedPostIds: [],
  repliesByPost: {},
  eventRsvpIds: [],
  communityIds: [],
  resourceBookmarkIds: [],
    connections: [
    { id: "demo-connection-arda", requesterId: "demo-student", recipientId: "demo-arda-demir", status: "ACCEPTED", conversationId: "demo-conversation-arda", updatedAt: now.toISOString() },
    { id: "demo-connection-ece", requesterId: "demo-ece-akin", recipientId: "demo-student", status: "PENDING", conversationId: null, updatedAt: new Date(now.getTime() - 15 * 60_000).toISOString() },
    { id: "demo-connection-mert", requesterId: "demo-student", recipientId: "demo-mert-kaya", status: "PENDING", conversationId: null, updatedAt: new Date(now.getTime() - 45 * 60_000).toISOString() },
  ],
    messages: [
    { id: "demo-message-1", conversationId: "demo-conversation-arda", senderId: "demo-arda-demir", body: "Selam Deniz, kampüs uygulamasının arayüzü için birlikte çalışmak ister misin?", readAt: null, deletedAt: null, createdAt: new Date(now.getTime() - 25 * 60_000).toISOString() },
    { id: "demo-message-2", conversationId: "demo-conversation-arda", senderId: "demo-student", body: "Olur, özellikle erişilebilirlik tarafını konuşabiliriz.", readAt: now.toISOString(), deletedAt: null, createdAt: new Date(now.getTime() - 18 * 60_000).toISOString() },
    ],
  };
};

let mutationQueue: Promise<unknown> = Promise.resolve();

async function ensureDirectories(): Promise<void> {
  await mkdir(uploadDirectory, { recursive: true });
}

function normalizeState(value: Partial<DemoState>): DemoState {
  const defaults = initialState();
  return {
    ...defaults,
    ...value,
    profile: { ...defaults.profile, ...value.profile },
    posts: Array.isArray(value.posts) ? value.posts : defaults.posts,
    resources: Array.isArray(value.resources) ? value.resources : defaults.resources,
    likedPostIds: Array.isArray(value.likedPostIds) ? value.likedPostIds : [],
    savedPostIds: Array.isArray(value.savedPostIds) ? value.savedPostIds : [],
    repliesByPost:
      value.repliesByPost && typeof value.repliesByPost === "object"
        ? value.repliesByPost
        : {},
    eventRsvpIds: Array.isArray(value.eventRsvpIds) ? value.eventRsvpIds : [],
    communityIds: Array.isArray(value.communityIds) ? value.communityIds : [],
    resourceBookmarkIds: Array.isArray(value.resourceBookmarkIds)
      ? value.resourceBookmarkIds
      : [],
    connections: Array.isArray(value.connections) ? value.connections : defaults.connections,
    messages: Array.isArray(value.messages) ? value.messages : defaults.messages,
  };
}

export async function getDemoState(): Promise<DemoState> {
  await ensureDirectories();
  try {
    return normalizeState(
      JSON.parse(await readFile(stateFile, "utf8")) as Partial<DemoState>,
    );
  } catch (error) {
    // Only a missing file means "no state yet". Any other failure (permissions,
    // I/O, a half-written file) must not overwrite what is on disk.
    const code = typeof error === "object" && error !== null && "code" in error
      ? (error as { code?: unknown }).code
      : undefined;
    if (code !== "ENOENT") throw error;
    const state = initialState();
    await writeFile(stateFile, JSON.stringify(state, null, 2), "utf8");
    return state;
  }
}

export function updateDemoState<T>(mutation: (state: DemoState) => T): Promise<T> {
  const operation = mutationQueue.then(async () => {
    const state = await getDemoState();
    const result = mutation(state);
    await writeFile(stateFile, JSON.stringify(state, null, 2), "utf8");
    return result;
  });
  mutationQueue = operation.then(
    () => undefined,
    () => undefined,
  );
  return operation;
}

function extensionOf(fileName: string): string {
  const extension = path.extname(fileName).toLowerCase();
  return /^\.[a-z0-9]{1,8}$/.test(extension) ? extension : "";
}

export async function saveDemoFile(
  bytes: Uint8Array,
  metadata: FileMetadata,
  userId: string,
): Promise<{ fileUrl: string; key: string }> {
  await ensureDirectories();
  const safeUser =
    userId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || "student";
  const key = `${safeUser}-${crypto.randomUUID()}${extensionOf(metadata.name)}`;
  await writeFile(path.join(uploadDirectory, key), bytes);
  return { key, fileUrl: `/api/demo-files/${key}` };
}

export async function readDemoFile(key: string): Promise<Uint8Array | null> {
  if (!/^[a-zA-Z0-9_-]+\.[a-z0-9]{1,8}$/.test(key)) return null;
  try {
    return new Uint8Array(await readFile(path.join(uploadDirectory, key)));
  } catch {
    return null;
  }
}
