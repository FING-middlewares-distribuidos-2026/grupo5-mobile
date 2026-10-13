import { validatePost } from '@/domain/postValidation';
import type {
  FeedPost,
  SocialRepository,
  UploadedImage,
  User,
} from '@/domain/social';
import { ApiError, type ApiClient } from './apiClient';

type ApiUser = { id: string; nombre: string; email: string };
type ApiPost = {
  id: string;
  texto?: string | null;
  creado: string;
  usuario: ApiUser;
  imagen?: UploadedImage | null;
};
type AuthResponse = { accessToken: string; usuario: ApiUser };
const mapUser = (user: ApiUser): User => ({
  id: user.id,
  name: user.nombre,
  email: user.email,
});
const mapPost = (post: ApiPost): FeedPost => ({
  id: post.id,
  text: post.texto ?? '',
  createdAt: post.creado,
  author: mapUser(post.usuario),
  image: post.imagen ?? null,
});

export function createHttpSocialRepository(
  client: ApiClient,
): SocialRepository {
  return {
    async restoreSession() {
      await client.restoreToken();
      if (!client.hasToken()) return null;
      try {
        return mapUser(await client.request<ApiUser>('/usuarios/me'));
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },
    async login(email, password) {
      return mapUser(
        (
          await client.authenticate<AuthResponse>('/auth/login', {
            email: email.trim().toLowerCase(),
            password,
          })
        ).usuario,
      );
    },
    async register({ name, email, password }) {
      return mapUser(
        (
          await client.authenticate<AuthResponse>('/auth/registro', {
            nombre: name.trim(),
            email: email.trim().toLowerCase(),
            password,
          })
        ).usuario,
      );
    },
    logout: client.logout,
    onSessionExpired: client.onSessionExpired,
    async listPosts(page = 0) {
      const result = await client.request<{
        contenido: ApiPost[];
        pagina: number;
        ultima: boolean;
      }>(`/publicaciones?pagina=${page}&tamanio=20`);
      return {
        posts: result.contenido.map(mapPost),
        page: result.pagina,
        last: result.ultima,
      };
    },
    async publishPost(input) {
      const validation = validatePost(input);
      if (validation) throw new Error(validation);
      let uploaded: UploadedImage | null = null;
      if (input.imageUri) {
        if (!input.image)
          throw new Error('Volvé a seleccionar la imagen para publicarla.');
        const form = new FormData();
        // React Native's FormData accepts a file descriptor instead of a browser Blob.
        form.append('file', {
          uri: input.image.uri,
          name: input.image.name,
          type: input.image.mimeType,
        } as unknown as Blob);
        uploaded = await client.request<UploadedImage>('/imagenes', {
          method: 'POST',
          body: form,
        });
      }
      return mapPost(
        await client.post<ApiPost>('/publicaciones', {
          texto: input.text.trim(),
          ...(uploaded
            ? {
                imagen: {
                  refS3: uploaded.refS3,
                  contentType: uploaded.contentType,
                },
              }
            : {}),
        }),
      );
    },
    readImage: (image) =>
      client.request<Uint8Array>(
        `/imagenes?key=${encodeURIComponent(image.refS3)}`,
        {},
        true,
        true,
      ),
  };
}
