import { describe, expect, it, jest } from '@jest/globals';
import { createApiClient } from '../src/data/apiClient';

import { response, memoryStorage } from './helpers/api';
const session = { accessToken: 'test-token', usuario: { id: 'u1' } };
const makeClient = (
  fetchImpl: typeof fetch,
  storage = memoryStorage(),
  timeoutMs = 30000,
) =>
  createApiClient({
    baseUrl: 'https://test.example/api/v1/',
    storage,
    fetchImpl,
    timeoutMs,
  });

describe('cliente HTTP', () => {
  it('guarda la sesión, envía Bearer y no envía el token al login', async () => {
    const fetchImpl = jest
      .fn<typeof fetch>()
      .mockResolvedValue(response(session));
    const storage = memoryStorage();
    const client = makeClient(fetchImpl, storage);
    await client.authenticate('/auth/login', {
      email: 'a@example.com',
      password: 'password',
    });
    expect(await storage.getItem()).toBe('test-token');
    await client.request('/usuarios/me');
    expect(fetchImpl.mock.calls[1][0]).toBe(
      'https://test.example/api/v1/usuarios/me',
    );
    expect(
      (fetchImpl.mock.calls[1][1]?.headers as Headers).get('Authorization'),
    ).toBe('Bearer test-token');
    expect(
      (fetchImpl.mock.calls[0][1]?.headers as Headers).get('Authorization'),
    ).toBeNull();
    await client.logout();
    expect(await storage.getItem()).toBeNull();
  });
  it('restaura tokens y limpia la sesión ante 401 autenticado', async () => {
    const fetchImpl = jest
      .fn<typeof fetch>()
      .mockResolvedValue(
        response({ message: 'Se requiere autenticación.' }, 401),
      );
    const storage = memoryStorage('expired');
    const client = makeClient(fetchImpl, storage);
    const expired = jest.fn();
    client.onSessionExpired(expired);
    await client.restoreToken();
    await expect(client.request('/usuarios/me')).rejects.toMatchObject({
      status: 401,
    });
    expect(expired).toHaveBeenCalledTimes(1);
    expect(await storage.getItem()).toBeNull();
  });
  it('las credenciales incorrectas no disparan expiración de sesión', async () => {
    const client = makeClient(
      jest.fn<typeof fetch>().mockResolvedValue(
        response(
          {
            message: 'Email o contraseña incorrectos.',
            code: 'invalid_credentials',
          },
          401,
        ),
      ),
    );
    const expired = jest.fn();
    client.onSessionExpired(expired);
    await expect(client.authenticate('/auth/login', {})).rejects.toMatchObject({
      code: 'invalid_credentials',
      message: 'Email o contraseña incorrectos.',
    });
    expect(expired).not.toHaveBeenCalled();
  });
  it('un 401 tardío no elimina una sesión nueva', async () => {
    let resolveOld!: (value: Response) => void;
    const fetchImpl = jest
      .fn<typeof fetch>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveOld = resolve;
          }),
      )
      .mockResolvedValue(response(session));
    const client = makeClient(fetchImpl, memoryStorage('old'));
    await client.restoreToken();
    const old = client.request('/usuarios/me');
    await client.authenticate('/auth/login', {});
    resolveOld(response({}, 401));
    await expect(old).rejects.toMatchObject({ status: 401 });
    expect(client.hasToken()).toBe(true);
  });
  it('un login pendiente no repone la sesión después de salir', async () => {
    let finish!: (value: Response) => void;
    const client = makeClient(
      jest.fn<typeof fetch>().mockImplementation(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      ),
    );
    const login = client.authenticate('/auth/login', {});
    await client.logout();
    finish(response(session));
    await expect(login).rejects.toThrow('La sesión cambió');
    expect(client.hasToken()).toBe(false);
  });
  it('mantiene el token ante errores de red y traduce respuestas HTML y validación', async () => {
    const fetchImpl = jest
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(response('<html>bad gateway</html>', 502))
      .mockResolvedValueOnce(
        response({ errors: [{ message: 'Email inválido.' }] }, 400),
      );
    const client = makeClient(fetchImpl, memoryStorage('token'));
    await client.restoreToken();
    await expect(client.request('/usuarios/me')).rejects.toThrow(
      'No se pudo conectar',
    );
    await expect(client.request('/usuarios/me')).rejects.toThrow('HTTP 502');
    await expect(client.request('/usuarios/me')).rejects.toThrow(
      'Email inválido.',
    );
    expect(client.hasToken()).toBe(true);
  });
  it('interrumpe solicitudes que exceden el tiempo de espera', async () => {
    const fetchImpl = jest.fn<typeof fetch>().mockImplementation(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () =>
            reject(new Error('aborted')),
          );
        }),
    );
    const client = makeClient(fetchImpl, memoryStorage('token'), 5);
    await client.restoreToken();
    await expect(client.request('/usuarios/me')).rejects.toThrow(
      'tardó demasiado',
    );
  });
  it('rechaza configuración ausente sin realizar solicitudes', async () => {
    const fetchImpl = jest.fn<typeof fetch>();
    const client = createApiClient({
      baseUrl: undefined,
      storage: memoryStorage(),
      fetchImpl,
    });
    await expect(client.authenticate('/auth/login', {})).rejects.toThrow(
      'EXPO_PUBLIC_API_BASE_URL',
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
