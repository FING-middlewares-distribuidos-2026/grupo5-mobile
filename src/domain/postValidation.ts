import type { NewPost } from './social';

export const MAX_POST_LENGTH = 500;
export const LIMIT_MESSAGE =
  'Te excediste del límite de 500 caracteres en el posteo.';

export function countPostCharacters(text: string): number {
  return Array.from(text).length;
}

export function validatePost(input: NewPost): string | null {
  if (countPostCharacters(input.text) > MAX_POST_LENGTH) return LIMIT_MESSAGE;
  if (!input.text.trim() && !input.imageUri) {
    return 'Escribí algo o agregá una imagen para publicar.';
  }
  return null;
}
