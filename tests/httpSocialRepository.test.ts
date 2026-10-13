import { describe, expect, it, jest } from '@jest/globals';
import { createApiClient } from '../src/data/apiClient';
import { createHttpSocialRepository } from '../src/data/httpSocialRepository';
import { response, memoryStorage } from './helpers/api';

const user = { id: 'u1', nombre: 'Ana', email: 'ana@example.com' };
const post = {
  id: 'p1',
  texto: 'Hola',
  creado: '2026-10-13T12:00:00',
  usuario: user,
};
function setup() {
  const fetchImpl = jest.fn<typeof fetch>();
  const client = createApiClient({
    baseUrl: 'https://test.example/api/v1',
    fetchImpl,
    storage: memoryStorage('saved-token'),
  });
  return { fetchImpl, client, repository: createHttpSocialRepository(client) };
}
describe('repositorio HTTP', () => {
  it('restaura el usuario real y no requiere red si no hay sesión', async () => {
    const { fetchImpl, client, repository } = setup();
    fetchImpl.mockResolvedValue(response(user));
    expect(await repository.restoreSession()).toEqual({
      id: 'u1',
      name: 'Ana',
      email: 'ana@example.com',
    });
    await client.logout();
    fetchImpl.mockClear();
    expect(await repository.restoreSession()).toBeNull();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('una sesión vencida vuelve al login y una falla de red permite reintentar', async () => {
    const { fetchImpl, repository } = setup();
    fetchImpl.mockResolvedValueOnce(response({}, 401));
    expect(await repository.restoreSession()).toBeNull();
    const second = setup();
    second.fetchImpl.mockRejectedValue(new TypeError('offline'));
    await expect(second.repository.restoreSession()).rejects.toThrow(
      'No se pudo conectar',
    );
  });
  it('login y registro usan email normalizado y nombres reales', async () => {
    const { fetchImpl, repository } = setup();
    fetchImpl.mockResolvedValue(
      response({ accessToken: 'new-token', usuario: user }),
    );
    expect((await repository.login(' ANA@EXAMPLE.COM ', 'password')).name).toBe(
      'Ana',
    );
    expect(JSON.parse(fetchImpl.mock.calls[0][1]?.body as string)).toEqual({
      email: 'ana@example.com',
      password: 'password',
    });
    await repository.register({
      name: ' Ana ',
      email: ' ANA@EXAMPLE.COM ',
      password: 'password',
    });
    expect(JSON.parse(fetchImpl.mock.calls[1][1]?.body as string)).toEqual({
      nombre: 'Ana',
      email: 'ana@example.com',
      password: 'password',
    });
  });
  it('conserva errores de email duplicado', async () => {
    const { fetchImpl, repository } = setup();
    fetchImpl.mockResolvedValue(
      response(
        {
          message: 'Ya existe una cuenta con ese email.',
          code: 'email_in_use',
        },
        409,
      ),
    );
    await expect(
      repository.register({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'password',
      }),
    ).rejects.toMatchObject({ status: 409, code: 'email_in_use' });
  });
  it('mapea páginas y publicaciones sin texto o imagen', async () => {
    const { fetchImpl, client, repository } = setup();
    await client.restoreToken();
    fetchImpl.mockResolvedValue(
      response({
        contenido: [{ ...post, texto: null }],
        pagina: 2,
        ultima: true,
      }),
    );
    const result = await repository.listPosts(2);
    expect(result).toMatchObject({
      page: 2,
      last: true,
      posts: [{ id: 'p1', text: '', image: null, author: { name: 'Ana' } }],
    });
    expect(fetchImpl.mock.calls[0][0]).toContain('pagina=2&tamanio=20');
  });
  it('sube imágenes antes de publicar y descarga bytes con Bearer', async () => {
    const { fetchImpl, client, repository } = setup();
    await client.restoreToken();
    const uploaded = { refS3: 'uploads/u1/a b', contentType: 'image/png' };
    fetchImpl
      .mockResolvedValueOnce(response(uploaded, 201))
      .mockResolvedValueOnce(response({ ...post, imagen: uploaded }, 201))
      .mockResolvedValueOnce(response(null));
    const image = {
      uri: 'file:///photo.png',
      name: 'photo.png',
      mimeType: 'image/png',
    };
    expect(
      (
        await repository.publishPost({
          text: ' Hola ',
          imageUri: image.uri,
          image,
        })
      ).image,
    ).toEqual(uploaded);
    expect(fetchImpl.mock.calls[0][1]?.body).toBeInstanceOf(FormData);
    expect(
      (fetchImpl.mock.calls[0][1]?.headers as Headers).has('Content-Type'),
    ).toBe(false);
    expect(JSON.parse(fetchImpl.mock.calls[1][1]?.body as string)).toEqual({
      texto: 'Hola',
      imagen: uploaded,
    });
    expect(await repository.readImage(uploaded)).toEqual(
      new Uint8Array([137, 80, 78, 71]),
    );
    expect(fetchImpl.mock.calls[2][0]).toContain('key=uploads%2Fu1%2Fa%20b');
  });
  it('no crea una publicación si falla la subida y no envía imagen para texto solo', async () => {
    const { fetchImpl, client, repository } = setup();
    await client.restoreToken();
    fetchImpl.mockResolvedValueOnce(
      response({ message: 'Almacenamiento no disponible.' }, 503),
    );
    await expect(
      repository.publishPost({
        text: '',
        imageUri: 'file:///photo.png',
        image: {
          uri: 'file:///photo.png',
          name: 'photo.png',
          mimeType: 'image/png',
        },
      }),
    ).rejects.toThrow('Almacenamiento');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    fetchImpl.mockResolvedValue(response(post, 201));
    await repository.publishPost({ text: 'Hola', imageUri: null });
    expect(JSON.parse(fetchImpl.mock.calls[1][1]?.body as string)).toEqual({
      texto: 'Hola',
    });
  });
});
