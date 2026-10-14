import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { TextDecoder, TextEncoder } from 'node:util';
import { createApiClient } from '../src/data/apiClient';
import { createHttpSocialRepository } from '../src/data/httpSocialRepository';
import { response, memoryStorage } from './helpers/api';

const mockImageBytes = new Uint8Array([137, 80, 78, 71, 0, 255]);
const mockReadFileBytes = jest.fn(async () => mockImageBytes);
jest.mock('expo-file-system', () => ({
  File: class {
    readonly uri: string;
    constructor(mockUri: string) {
      this.uri = mockUri;
    }
    get name() {
      return this.uri.split('/').pop() ?? 'image';
    }
    get type() {
      return this.name.endsWith('.png') ? 'image/png' : 'image/jpeg';
    }
    bytes() {
      return mockReadFileBytes();
    }
  },
}));

// Use Expo's actual serializer: a mocked fetch alone cannot detect invalid parts.
const { convertFormDataAsync } = jest.requireActual<{
  convertFormDataAsync(
    form: FormData,
    boundary?: string,
  ): Promise<{ body: Uint8Array; boundary: string }>;
}>('expo/src/winter/fetch/convertFormData');
const { installFormDataPatch } = jest.requireActual<{
  installFormDataPatch(form: typeof FormData): typeof FormData;
}>('expo/src/winter/FormData');
const { default: NativeFormData } = jest.requireActual<{
  default: typeof FormData;
}>('react-native/Libraries/Network/FormData');
globalThis.FormData = installFormDataPatch(NativeFormData);
globalThis.TextEncoder = TextEncoder;
globalThis.TextDecoder = TextDecoder;

beforeEach(() => {
  mockReadFileBytes.mockClear();
});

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
  it.each([
    { text: '', filename: 'photo.png', mimeType: 'image/png' },
    { text: 'Foto con texto', filename: 'photo.jpg', mimeType: 'image/jpeg' },
  ])(
    'serializa $filename con el conversor real de Expo antes de publicar',
    async ({ text, filename, mimeType }) => {
      const { fetchImpl, client, repository } = setup();
      await client.restoreToken();
      const uploaded = { refS3: 'uploads/u1/image', contentType: mimeType };
      let multipart: Uint8Array | undefined;
      fetchImpl.mockImplementation(async (url, options) => {
        if (String(url).endsWith('/imagenes')) {
          expect((options?.headers as Headers).get('Authorization')).toBe(
            'Bearer saved-token',
          );
          expect((options?.headers as Headers).has('Content-Type')).toBe(false);
          const converted = await convertFormDataAsync(
            options?.body as FormData,
            'test-boundary',
          );
          multipart = converted.body;
          return response(uploaded, 201);
        }
        return response({ ...post, texto: text, imagen: uploaded }, 201);
      });
      const uri = `file:///cache/${filename}`;
      await repository.publishPost({
        text,
        imageUri: uri,
        image: { uri, name: filename, mimeType },
      });
      expect(mockReadFileBytes).toHaveBeenCalledTimes(1);
      const serialized = new TextDecoder().decode(multipart);
      expect(serialized).toContain(
        `content-disposition: form-data; name="file"; filename="${filename}"`,
      );
      expect(serialized).toContain(`content-type: ${mimeType}`);
      expect(serialized).toContain('--test-boundary--');
      const payloadStart = serialized.indexOf('\r\n\r\n') + 4;
      expect(
        multipart?.slice(payloadStart, payloadStart + mockImageBytes.length),
      ).toEqual(mockImageBytes);
      expect(JSON.parse(fetchImpl.mock.calls[1][1]?.body as string)).toEqual({
        texto: text,
        imagen: uploaded,
      });
    },
  );
  it('el conversor real rechaza el descriptor URI que causaba el error', async () => {
    const form = new FormData();
    form.append('file', {
      uri: 'file:///photo.png',
      name: 'photo.png',
      type: 'image/png',
    } as unknown as Blob);
    await expect(convertFormDataAsync(form)).rejects.toThrow(
      'Unsupported FormDataPart implementation',
    );
  });
  it('conserva el error de lectura del archivo y no crea la publicación', async () => {
    const { fetchImpl, client, repository } = setup();
    await client.restoreToken();
    mockReadFileBytes.mockRejectedValueOnce(
      new Error('No se pudo leer la imagen.'),
    );
    fetchImpl.mockImplementation(async (_url, options) => {
      await convertFormDataAsync(options?.body as FormData);
      return response({}, 201);
    });
    const uri = 'file:///photo.png';
    await expect(
      repository.publishPost({
        text: 'Mi borrador',
        imageUri: uri,
        image: { uri, name: 'photo.png', mimeType: 'image/png' },
      }),
    ).rejects.toThrow('No se pudo leer la imagen.');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
