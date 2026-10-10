import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SocialRepository } from '@/domain/social';
import { createLocalSocialRepository } from './localSocialRepository';

// Al integrar Spring Boot, cambiar únicamente esta asignación por el adaptador HTTP.
export const socialRepository: SocialRepository =
  createLocalSocialRepository(AsyncStorage);
