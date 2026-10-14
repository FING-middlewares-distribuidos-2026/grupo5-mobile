import * as ImagePicker from 'expo-image-picker';
import type { SelectedImage } from '@/domain/social';

const MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};
export async function chooseImage(): Promise<SelectedImage | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted)
    throw new Error('Permití el acceso a la galería para elegir una imagen.');
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
  });
  if (result.canceled || !result.assets[0]) return null;
  const asset = result.assets[0];
  const name = asset.fileName ?? asset.uri.split('/').pop() ?? 'imagen';
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const mimeType = asset.mimeType ?? MIME_TYPES[extension];
  if (!mimeType || !Object.values(MIME_TYPES).includes(mimeType))
    throw new Error('La imagen debe ser JPG, PNG, WEBP o GIF.');
  if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024)
    throw new Error('La imagen no puede superar los 10 MB.');
  return { uri: asset.uri, name, mimeType, size: asset.fileSize };
}
