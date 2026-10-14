import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { Text, View, Pressable } from 'react-native';
import type { FeedPost, PostPage, User } from '../src/domain/social';
import {
  SocialProvider,
  useSocial,
} from '../src/features/social/SocialProvider';

const user: User = { id: 'u1', name: 'Ana', email: 'ana@example.com' };
const post = (id: string): FeedPost => ({
  id,
  text: id,
  author: user,
  createdAt: '2026-10-13T12:00:00',
  image: null,
});
const mockRepository = {
  restoreSession: jest.fn<() => Promise<User | null>>(),
  login: jest.fn<() => Promise<User>>(),
  register: jest.fn<() => Promise<User>>(),
  logout: jest.fn<() => Promise<void>>(),
  listPosts: jest.fn<(page?: number) => Promise<PostPage>>(),
  publishPost: jest.fn<() => Promise<FeedPost>>(),
  onSessionExpired: jest.fn<(listener: () => void) => () => void>(),
};
let mockExpire: () => void;
jest.mock('../src/data/repository', () => ({
  get socialRepository() {
    return mockRepository;
  },
}));
jest.mock('../src/data/imageCache', () => ({ clearImageCache: jest.fn() }));
function Harness() {
  const social = useSocial();
  return (
    <View>
      <Text>{social.loading ? 'iniciando' : 'listo'}</Text>
      <Text>{social.user?.name ?? 'sin sesión'}</Text>
      <Text testID="posts">
        {social.posts.map((item) => item.id).join(',')}
      </Text>
      <Text>{social.startupError}</Text>
      <Text>{social.feedError}</Text>
      <Pressable
        accessibilityLabel="login"
        onPress={() => void social.login('ana@example.com', 'password')}
      />
      <Pressable
        accessibilityLabel="logout"
        onPress={() => void social.logout()}
      />
      <Pressable
        accessibilityLabel="more"
        onPress={() => void social.loadMore()}
      />
      <Pressable
        accessibilityLabel="refresh"
        onPress={() => void social.refreshPosts()}
      />
      <Pressable
        accessibilityLabel="retry"
        onPress={() => void social.retry()}
      />
    </View>
  );
}
const mount = () =>
  render(
    <SocialProvider>
      <Harness />
    </SocialProvider>,
  );
beforeEach(() => {
  Object.values(mockRepository).forEach((mock) => mock.mockReset());
  mockRepository.restoreSession.mockResolvedValue(null);
  mockRepository.login.mockResolvedValue(user);
  mockRepository.register.mockResolvedValue(user);
  mockRepository.logout.mockResolvedValue();
  mockRepository.listPosts.mockResolvedValue({
    posts: [post('p1')],
    page: 0,
    last: false,
  });
  mockRepository.onSessionExpired.mockImplementation((listener) => {
    mockExpire = listener;
    return () => undefined;
  });
});
describe('sesión y feed remotos', () => {
  it('no solicita un feed protegido antes del login', async () => {
    const screen = await mount();
    await waitFor(() => expect(screen.getByText('listo')).toBeTruthy());
    expect(mockRepository.listPosts).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('login'));
    await waitFor(() => expect(screen.getByText('Ana')).toBeTruthy());
    expect(mockRepository.listPosts).toHaveBeenCalledWith(0);
  });
  it('restaura sesión antes de leer el feed, agrega páginas únicas y refresca desde cero', async () => {
    mockRepository.restoreSession.mockResolvedValue(user);
    const screen = await mount();
    await waitFor(() => expect(screen.getByText('listo')).toBeTruthy());
    mockRepository.listPosts.mockResolvedValueOnce({
      posts: [post('p1'), post('p2')],
      page: 1,
      last: true,
    });
    await fireEvent.press(screen.getByLabelText('more'));
    await waitFor(() =>
      expect(screen.getByTestId('posts').props.children).toBe('p1,p2'),
    );
    expect(mockRepository.listPosts).toHaveBeenLastCalledWith(1);
    mockRepository.listPosts.mockResolvedValueOnce({
      posts: [post('p3')],
      page: 0,
      last: true,
    });
    await fireEvent.press(screen.getByLabelText('refresh'));
    await waitFor(() =>
      expect(screen.getByTestId('posts').props.children).toBe('p3'),
    );
  });
  it('mantiene el usuario cuando falla el feed inicial y permite reintentar', async () => {
    mockRepository.listPosts.mockRejectedValueOnce(new Error('Sin conexión'));
    const screen = await mount();
    await waitFor(() => expect(screen.getByText('listo')).toBeTruthy());
    await fireEvent.press(screen.getByLabelText('login'));
    await waitFor(() => expect(screen.getByText('Sin conexión')).toBeTruthy());
    expect(screen.getByText('Ana')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('refresh'));
    await waitFor(() =>
      expect(screen.getByTestId('posts').props.children).toBe('p1'),
    );
  });
  it('un feed pendiente no reaparece tras salir y evita solicitudes duplicadas', async () => {
    mockRepository.restoreSession.mockResolvedValue(user);
    const screen = await mount();
    await waitFor(() => expect(screen.getByText('listo')).toBeTruthy());
    let finish!: (page: PostPage) => void;
    mockRepository.listPosts.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    await fireEvent.press(screen.getByLabelText('refresh'));
    await fireEvent.press(screen.getByLabelText('more'));
    expect(mockRepository.listPosts).toHaveBeenCalledTimes(2);
    await fireEvent.press(screen.getByLabelText('logout'));
    await act(async () =>
      finish({ posts: [post('late')], page: 0, last: true }),
    );
    expect(screen.getByText('sin sesión')).toBeTruthy();
    expect(screen.getByTestId('posts').props.children).toBe('');
  });
  it('una sesión vencida limpia usuario y publicaciones', async () => {
    mockRepository.restoreSession.mockResolvedValue(user);
    const screen = await mount();
    await waitFor(() => expect(screen.getByText('listo')).toBeTruthy());
    await act(async () => mockExpire());
    expect(screen.getByText('sin sesión')).toBeTruthy();
    expect(screen.getByTestId('posts').props.children).toBe('');
  });
  it('una restauración sin red permite reintentar sin simular una sesión', async () => {
    mockRepository.restoreSession.mockRejectedValueOnce(
      new Error('Backend no disponible'),
    );
    const screen = await mount();
    await waitFor(() =>
      expect(screen.getByText('Backend no disponible')).toBeTruthy(),
    );
    expect(mockRepository.listPosts).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByLabelText('retry'));
    await waitFor(() => expect(screen.getByText('sin sesión')).toBeTruthy());
  });
});
