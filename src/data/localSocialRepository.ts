import type { FeedPost, Post, SocialRepository, User } from '@/domain/social';
import { validatePost } from '@/domain/postValidation';

export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<unknown>;
};

type LocalState = {
  users: User[];
  posts: Post[];
  sessionUserId: string | null;
};

const STORAGE_KEY = 'plaza-mobile-demo-v1';
const DEMO_PASSWORD = 'demo12345';

const seedState: LocalState = {
  users: [
    { id: 'alex', nick: 'alex', name: 'Alex Demo', avatarUri: null },
    { id: 'luna', nick: 'luna', name: 'Luna Rivera', avatarUri: null },
    { id: 'nico', nick: 'nico', name: 'Nico Torres', avatarUri: null },
  ],
  posts: [
    {
      id: 'seed-3',
      authorId: 'luna',
      text: 'Una pausa para mirar el cielo violeta de hoy ✨',
      imageUri: null,
      createdAt: '2026-09-29T17:00:00.000Z',
    },
    {
      id: 'seed-2',
      authorId: 'nico',
      text: '¿Qué están creando esta semana? Yo estoy probando Plaza.',
      imageUri: null,
      createdAt: '2026-09-29T15:30:00.000Z',
    },
    {
      id: 'seed-1',
      authorId: 'alex',
      text: '¡Bienvenidos a Plaza! Publicá una idea o una foto para empezar.',
      imageUri: null,
      createdAt: '2026-09-29T14:00:00.000Z',
    },
  ],
  sessionUserId: null,
};

function withAuthor(post: Post, users: User[]): FeedPost {
  const author = users.find((user) => user.id === post.authorId);
  if (!author) throw new Error('No se pudo encontrar el autor del posteo.');
  return { ...post, author: { ...author } };
}

export function createLocalSocialRepository(
  storage: KeyValueStorage,
): SocialRepository {
  let statePromise: Promise<LocalState> | null = null;
  let mutationQueue: Promise<unknown> = Promise.resolve();

  async function read(): Promise<LocalState> {
    if (!statePromise) {
      statePromise = (async () => {
        const saved = await storage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved) as LocalState;
        const initial: LocalState = {
          users: seedState.users.map((user) => ({ ...user })),
          posts: seedState.posts.map((post) => ({ ...post })),
          sessionUserId: null,
        };
        await storage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      })().catch((error: unknown) => {
        statePromise = null;
        throw error;
      });
    }
    return statePromise;
  }

  function mutate<T>(
    change: (state: LocalState) => Promise<T> | T,
  ): Promise<T> {
    const next = mutationQueue.then(async () => change(await read()));
    mutationQueue = next.catch(() => undefined);
    return next;
  }

  async function persist(next: LocalState): Promise<void> {
    await storage.setItem(STORAGE_KEY, JSON.stringify(next));
    statePromise = Promise.resolve(next);
  }

  return {
    async restoreSession() {
      const state = await read();
      const user = state.users.find(
        (entry) => entry.id === state.sessionUserId,
      );
      return user ? { ...user } : null;
    },
    login(nick, password) {
      return mutate(async (state) => {
        const user = state.users.find(
          (entry) => entry.nick === nick.trim().toLowerCase(),
        );
        if (!user || password !== DEMO_PASSWORD) {
          throw new Error('Nick o contraseña incorrectos.');
        }
        await persist({ ...state, sessionUserId: user.id });
        return { ...user };
      });
    },
    logout() {
      return mutate(async (state) => {
        await persist({ ...state, sessionUserId: null });
      });
    },
    async listPosts() {
      const state = await read();
      return [...state.posts]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((post) => withAuthor(post, state.users));
    },
    publishPost(authorId, input) {
      return mutate(async (state) => {
        if (state.sessionUserId !== authorId)
          throw new Error('Iniciá sesión para publicar.');
        const validation = validatePost(input);
        if (validation) throw new Error(validation);
        const post: Post = {
          id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          authorId,
          text: input.text.trim(),
          imageUri: input.imageUri,
          createdAt: new Date().toISOString(),
        };
        await persist({ ...state, posts: [post, ...state.posts] });
        return withAuthor(post, state.users);
      });
    },
    updateAvatar(userId, avatarUri) {
      return mutate(async (state) => {
        if (state.sessionUserId !== userId)
          throw new Error('Iniciá sesión para cambiar tu foto.');
        const user = state.users.find((entry) => entry.id === userId);
        if (!user) throw new Error('No se encontró el usuario.');
        const updated = { ...user, avatarUri };
        await persist({
          ...state,
          users: state.users.map((entry) =>
            entry.id === userId ? updated : entry,
          ),
        });
        return { ...updated };
      });
    },
  };
}
