import { fetch as expoFetch } from 'expo/fetch';
import * as SecureStore from 'expo-secure-store';
import { createApiClient } from './apiClient';
import { createHttpSocialRepository } from './httpSocialRepository';

// Scope stored sessions to the configured backend so a new build cannot reuse another server's token.
const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
const tokenKey = `plaza.session.${String(baseUrl ?? '')
  .split('')
  .map((char) => char.charCodeAt(0).toString(16))
  .join('')}`;
const client = createApiClient({
  baseUrl,
  fetchImpl: expoFetch,
  storage: {
    getItem: () => SecureStore.getItemAsync(tokenKey),
    setItem: (value) => SecureStore.setItemAsync(tokenKey, value),
    removeItem: () => SecureStore.deleteItemAsync(tokenKey),
  },
});
export const socialRepository = createHttpSocialRepository(client);
