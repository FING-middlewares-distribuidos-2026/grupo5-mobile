import { Directory, File, Paths } from 'expo-file-system';
import type { UploadedImage } from '@/domain/social';
import { socialRepository } from './repository';

const cache = new Map<string, Promise<string>>();
let generation = 0;
export function clearImageCache() {
  generation++;
  cache.clear();
  try {
    const directory = new Directory(Paths.cache, 'plaza-images');
    if (directory.exists) directory.delete();
  } catch {
    /* The OS can already have removed temporary files. */
  }
}

export function loadImage(image: UploadedImage): Promise<string> {
  const existing = cache.get(image.refS3);
  if (existing)
    return existing.then((uri) => {
      if (new File(uri).exists) return uri;
      cache.delete(image.refS3);
      return loadImage(image);
    });
  const version = generation;
  const pending = (async () => {
    const bytes = await socialRepository.readImage(image);
    if (version !== generation) throw new Error('La sesión cambió.');
    const directory = new Directory(Paths.cache, 'plaza-images');
    directory.create({ idempotent: true, intermediates: true });
    const extension =
      (
        {
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/webp': 'webp',
          'image/gif': 'gif',
        } as Record<string, string>
      )[image.contentType] ?? 'img';
    const file = new File(
      directory,
      `${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`,
    );
    file.write(bytes);
    return file.uri;
  })().catch((error) => {
    if (cache.get(image.refS3) === pending) cache.delete(image.refS3);
    throw error;
  });
  cache.set(image.refS3, pending);
  return pending;
}

export function invalidateImage(key: string) {
  const pending = cache.get(key);
  cache.delete(key);
  void pending
    ?.then((uri) => {
      const file = new File(uri);
      if (file.exists) file.delete();
    })
    .catch(() => undefined);
}
