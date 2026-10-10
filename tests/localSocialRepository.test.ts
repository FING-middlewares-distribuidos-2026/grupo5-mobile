import { describe, expect, it } from '@jest/globals';
import {
  createLocalSocialRepository,
  type KeyValueStorage,
} from '../src/data/localSocialRepository';
import {
  countPostCharacters,
  LIMIT_MESSAGE,
} from '../src/domain/postValidation';

function memoryStorage() {
  const data = new Map<string, string>();
  const storage: KeyValueStorage = {
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      data.set(key, value);
    },
  };
  return { data, storage };
}

describe('repositorio local de la demo', () => {
  it('valida credenciales y restaura la sesión después de reiniciar el repositorio', async () => {
    const { storage } = memoryStorage();
    const first = createLocalSocialRepository(storage);
    expect(await first.restoreSession()).toBeNull();
    await expect(first.login('alex', 'incorrecta')).rejects.toThrow(
      'Nick o contraseña incorrectos',
    );
    expect((await first.login(' ALEX ', 'demo12345')).nick).toBe('alex');

    const reopened = createLocalSocialRepository(storage);
    expect((await reopened.restoreSession())?.nick).toBe('alex');
    await reopened.logout();
    expect(await reopened.restoreSession()).toBeNull();
  });

  it('comparte los posteos entre cuentas y muestra el avatar actualizado del autor', async () => {
    const { storage } = memoryStorage();
    const repository = createLocalSocialRepository(storage);
    const alex = await repository.login('alex', 'demo12345');
    await repository.publishPost(alex.id, {
      text: 'Hola desde Alex',
      imageUri: null,
    });
    await repository.updateAvatar(alex.id, 'file:///avatar-alex.jpg');
    await repository.logout();
    await repository.login('luna', 'demo12345');

    const posts = await repository.listPosts();
    const alexPost = posts.find((post) => post.text === 'Hola desde Alex');
    expect(alexPost?.author.nick).toBe('alex');
    expect(alexPost?.author.avatarUri).toBe('file:///avatar-alex.jpg');
    await expect(
      repository.publishPost(alex.id, { text: 'Falso autor', imageUri: null }),
    ).rejects.toThrow('Iniciá sesión');
  });

  it('acepta 500 caracteres, rechaza 501 y permite publicar solo una imagen', async () => {
    const { storage } = memoryStorage();
    const repository = createLocalSocialRepository(storage);
    const alex = await repository.login('alex', 'demo12345');
    expect(countPostCharacters('😀')).toBe(1);
    await repository.publishPost(alex.id, {
      text: '😀'.repeat(500),
      imageUri: null,
    });
    await expect(
      repository.publishPost(alex.id, {
        text: '😀'.repeat(501),
        imageUri: null,
      }),
    ).rejects.toThrow(LIMIT_MESSAGE);
    await expect(
      repository.publishPost(alex.id, { text: '  ', imageUri: null }),
    ).rejects.toThrow('Escribí algo');
    const imagePost = await repository.publishPost(alex.id, {
      text: '',
      imageUri: 'file:///foto.jpg',
    });
    expect(imagePost.imageUri).toBe('file:///foto.jpg');
    expect(imagePost.text).toBe('');
  });

  it('no publica si falla el guardado local', async () => {
    const { data, storage } = memoryStorage();
    const repository = createLocalSocialRepository(storage);
    const alex = await repository.login('alex', 'demo12345');
    const before = (await repository.listPosts()).length;
    const failingStorage: KeyValueStorage = {
      getItem: storage.getItem,
      async setItem() {
        throw new Error('Disco lleno');
      },
    };
    const reopened = createLocalSocialRepository(failingStorage);
    await expect(
      reopened.publishPost(alex.id, { text: 'No se guarda', imageUri: null }),
    ).rejects.toThrow('Disco lleno');
    expect(
      (await createLocalSocialRepository(storage).listPosts()).length,
    ).toBe(before);
    expect(data.size).toBe(1);
  });
});
