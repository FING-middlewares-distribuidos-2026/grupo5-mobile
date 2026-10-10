import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

export async function chooseImage(): Promise<string | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Permití el acceso a la galería para elegir una imagen.');
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
  });
  if (result.canceled || !result.assets[0]) return null;
  return result.assets[0].uri;
}

export async function persistImage(uri: string): Promise<string> {
  const directory = new Directory(Paths.document, 'plaza-images');
  directory.create({ idempotent: true });
  const extension = uri.split('?')[0].split('.').pop()?.toLowerCase();
  const safeExtension =
    extension && /^(jpg|jpeg|png|webp|heic|gif)$/.test(extension)
      ? extension
      : 'jpg';
  const target = new File(
    directory,
    `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExtension}`,
  );
  await new File(uri).copy(target);
  return target.uri;
}
