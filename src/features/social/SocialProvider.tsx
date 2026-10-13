import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type { PropsWithChildren } from 'react';
import { socialRepository } from '@/data/repository';
import { clearImageCache } from '@/data/imageCache';
import type { FeedPost, NewPost, Registration, User } from '@/domain/social';

type SocialContextValue = {
  user: User | null;
  posts: FeedPost[];
  loading: boolean;
  startupError: string | null;
  feedError: string | null;
  feedBusy: boolean;
  hasMore: boolean;
  retry: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: Registration) => Promise<void>;
  logout: () => Promise<void>;
  refreshPosts: () => Promise<void>;
  loadMore: () => Promise<void>;
  publish: (input: NewPost) => Promise<void>;
};
const SocialContext = createContext<SocialContextValue | null>(null);
const message = (error: unknown) =>
  error instanceof Error
    ? error.message
    : 'No se pudo conectar con el backend. Intentá nuevamente.';

export function SocialProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [startupError, setStartupError] = useState<string | null>(null);
  const [feedError, setFeedError] = useState<string | null>(null);
  const [feedBusy, setFeedBusy] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const generation = useRef(0);
  const currentPage = useRef(0);
  const pendingFeed = useRef(false);
  const sessionUser = useRef<User | null>(null);

  const clearSession = useCallback(() => {
    generation.current++;
    sessionUser.current = null;
    pendingFeed.current = false;
    setUser(null);
    setPosts([]);
    setHasMore(false);
    setFeedBusy(false);
    setFeedError(null);
    setLoading(false);
    setStartupError(null);
    clearImageCache();
  }, []);

  const fetchPage = useCallback(async (page: number, replace: boolean) => {
    if (!sessionUser.current || pendingFeed.current) return;
    const version = generation.current;
    pendingFeed.current = true;
    setFeedBusy(true);
    setFeedError(null);
    try {
      const result = await socialRepository.listPosts(page);
      if (version !== generation.current) return;
      setPosts((previous) => {
        const combined = replace
          ? result.posts
          : [...previous, ...result.posts];
        return combined.filter(
          (post, index) =>
            combined.findIndex((item) => item.id === post.id) === index,
        );
      });
      currentPage.current = result.page;
      setHasMore(!result.last);
    } catch (error) {
      if (version === generation.current) setFeedError(message(error));
    } finally {
      if (version === generation.current) {
        pendingFeed.current = false;
        setFeedBusy(false);
      }
    }
  }, []);

  const retry = useCallback(async () => {
    const version = ++generation.current;
    setLoading(true);
    setStartupError(null);
    try {
      const restored = await socialRepository.restoreSession();
      if (version !== generation.current) return;
      sessionUser.current = restored;
      setUser(restored);
      if (restored) await fetchPage(0, true);
    } catch (error) {
      if (version === generation.current) setStartupError(message(error));
    } finally {
      if (version === generation.current) setLoading(false);
    }
  }, [fetchPage]);

  useEffect(() => {
    const unsubscribe = socialRepository.onSessionExpired(clearSession);
    const lifecycle = generation;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) return retry();
    });
    return () => {
      active = false;
      lifecycle.current++;
      unsubscribe();
    };
  }, [clearSession, retry]);

  async function authenticate(action: () => Promise<User>) {
    const version = ++generation.current;
    const nextUser = await action();
    if (version !== generation.current) return;
    sessionUser.current = nextUser;
    setUser(nextUser);
    setPosts([]);
    pendingFeed.current = false;
    await fetchPage(0, true);
  }

  async function logout() {
    const clearing = socialRepository.logout();
    clearSession();
    await clearing;
  }

  async function publish(input: NewPost) {
    if (!sessionUser.current) throw new Error('Iniciá sesión para publicar.');
    const version = generation.current;
    const post = await socialRepository.publishPost(input);
    if (version !== generation.current) return;
    setPosts((previous) => [
      post,
      ...previous.filter((item) => item.id !== post.id),
    ]);
  }

  return (
    <SocialContext.Provider
      value={{
        user,
        posts,
        loading,
        startupError,
        feedError,
        feedBusy,
        hasMore,
        retry,
        login: (email, password) =>
          authenticate(() => socialRepository.login(email, password)),
        register: (input) =>
          authenticate(() => socialRepository.register(input)),
        logout,
        refreshPosts: () => fetchPage(0, true),
        loadMore: () => fetchPage(currentPage.current + 1, false),
        publish,
      }}
    >
      {children}
    </SocialContext.Provider>
  );
}

export function useSocial() {
  const value = useContext(SocialContext);
  if (!value) throw new Error('useSocial requiere SocialProvider.');
  return value;
}
