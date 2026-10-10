import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { PropsWithChildren } from 'react';
import { socialRepository } from '@/data/repository';
import type { FeedPost, NewPost, User } from '@/domain/social';

type SocialContextValue = {
  user: User | null;
  posts: FeedPost[];
  loading: boolean;
  startupError: string | null;
  retry: () => Promise<void>;
  login: (nick: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshPosts: () => Promise<void>;
  publish: (input: NewPost) => Promise<void>;
  updateAvatar: (uri: string | null) => Promise<void>;
};

const SocialContext = createContext<SocialContextValue | null>(null);

export function SocialProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [startupError, setStartupError] = useState<string | null>(null);

  const retry = useCallback(async () => {
    setLoading(true);
    setStartupError(null);
    try {
      const restored = await socialRepository.restoreSession();
      const nextPosts = await socialRepository.listPosts();
      setPosts(nextPosts);
      setUser(restored);
    } catch {
      setStartupError('No pudimos cargar los datos locales. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      socialRepository.restoreSession(),
      socialRepository.listPosts(),
    ])
      .then(([restored, nextPosts]) => {
        if (!active) return;
        setUser(restored);
        setPosts(nextPosts);
      })
      .catch(() => {
        if (active)
          setStartupError(
            'No pudimos cargar los datos locales. Intentá de nuevo.',
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function login(nick: string, password: string) {
    const nextUser = await socialRepository.login(nick, password);
    const nextPosts = await socialRepository.listPosts();
    setPosts(nextPosts);
    setUser(nextUser);
  }

  async function logout() {
    await socialRepository.logout();
    setUser(null);
    setPosts([]);
  }

  async function refreshPosts() {
    setPosts(await socialRepository.listPosts());
  }

  async function publish(input: NewPost) {
    if (!user) throw new Error('Iniciá sesión para publicar.');
    const post = await socialRepository.publishPost(user.id, input);
    setPosts((current) => [post, ...current]);
  }

  async function updateAvatar(uri: string | null) {
    if (!user) throw new Error('Iniciá sesión para cambiar tu foto.');
    const updated = await socialRepository.updateAvatar(user.id, uri);
    setUser(updated);
    setPosts(await socialRepository.listPosts());
  }

  return (
    <SocialContext.Provider
      value={{
        user,
        posts,
        loading,
        startupError,
        retry,
        login,
        logout,
        refreshPosts,
        publish,
        updateAvatar,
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
