export type TokenStorage = {
  getItem(): Promise<string | null>;
  setItem(value: string): Promise<void>;
  removeItem(): Promise<void>;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function createApiClient({
  baseUrl,
  storage,
  fetchImpl = fetch,
  timeoutMs = 30000,
}: {
  baseUrl: string | undefined;
  storage: TokenStorage;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}) {
  let token: string | null = null;
  let revision = 0;
  let storageQueue: Promise<void> = Promise.resolve();
  const listeners = new Set<() => void>();

  function saveToken(value: string | null) {
    token = value;
    revision++;
    const next = storageQueue
      .catch(() => undefined)
      .then(() => (value ? storage.setItem(value) : storage.removeItem()));
    storageQueue = next;
    return next;
  }

  async function request<T>(
    path: string,
    options: RequestInit = {},
    authenticated = true,
    binary = false,
  ): Promise<T> {
    if (!baseUrl || !/^https?:\/\//.test(baseUrl))
      throw new ApiError(
        'Falta configurar EXPO_PUBLIC_API_BASE_URL con la dirección del backend.',
      );
    const requestToken = authenticated ? token : null;
    if (authenticated && !requestToken)
      throw new ApiError('Iniciá sesión para continuar.', 401);
    const headers = new Headers(options.headers);
    if (requestToken) headers.set('Authorization', `Bearer ${requestToken}`);
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), timeoutMs);
    try {
      const response = await fetchImpl(
        `${baseUrl.replace(/\/+$/, '')}${path}`,
        { ...options, headers, signal: abort.signal },
      );
      if (response.ok && binary)
        return new Uint8Array(await response.arrayBuffer()) as T;
      const body = response.status === 204 ? '' : await response.text();
      let data: {
        message?: string;
        code?: string;
        errors?: { message?: string }[];
      } | null = null;
      try {
        data = body ? JSON.parse(body) : null;
      } catch {
        /* Proxies can return HTML on failure. */
      }
      if (!response.ok) {
        if (response.status === 401 && requestToken && token === requestToken) {
          const clearing = saveToken(null);
          listeners.forEach((listener) => listener());
          await clearing;
        }
        throw new ApiError(
          data?.errors
            ?.map((error) => error.message)
            .filter(Boolean)
            .join(' ') ||
            data?.message ||
            `No se pudo completar la solicitud (HTTP ${response.status}).`,
          response.status,
          data?.code,
        );
      }
      if (!data && body)
        throw new ApiError('El servidor devolvió una respuesta inválida.');
      return data as T;
    } catch (error) {
      if (abort.signal.aborted)
        throw new ApiError(
          'El backend tardó demasiado en responder. Intentá nuevamente.',
        );
      if (error instanceof TypeError)
        throw new ApiError(
          'No se pudo conectar con el backend. Revisá la conexión e intentá nuevamente.',
        );
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }

  function post<T>(path: string, data: unknown, authenticated = true) {
    return request<T>(
      path,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
      authenticated,
    );
  }

  return {
    request,
    post,
    hasToken: () => Boolean(token),
    async restoreToken() {
      const before = revision;
      const saved = await storage.getItem();
      if (revision === before) {
        token = saved;
        revision++;
      }
    },
    async authenticate<T extends { accessToken: string; usuario: unknown }>(
      path: string,
      data: unknown,
    ) {
      const before = revision;
      const session = await post<T>(path, data, false);
      if (!session?.accessToken || !session.usuario)
        throw new ApiError('El servidor devolvió una sesión inválida.');
      if (revision !== before)
        throw new ApiError('La sesión cambió. Intentá nuevamente.');
      try {
        await saveToken(session.accessToken);
      } catch (error) {
        token = null;
        throw error;
      }
      return session;
    },
    logout: () => saveToken(null),
    onSessionExpired(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
export type ApiClient = ReturnType<typeof createApiClient>;
