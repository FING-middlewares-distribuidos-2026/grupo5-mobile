import type { TokenStorage } from '../../src/data/apiClient';

export function response(data: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => (typeof data === 'string' ? data : JSON.stringify(data)),
    arrayBuffer: async () => new Uint8Array([137, 80, 78, 71]).buffer,
  } as Response;
}
export function memoryStorage(initial: string | null = null): TokenStorage {
  let value = initial;
  return {
    getItem: async () => value,
    setItem: async (next) => {
      value = next;
    },
    removeItem: async () => {
      value = null;
    },
  };
}
