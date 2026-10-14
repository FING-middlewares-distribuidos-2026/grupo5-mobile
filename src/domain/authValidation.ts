import type { Registration } from './social';

export function validateLogin(email: string, password: string): string | null {
  if (!email.trim() || !password) return 'Ingresá tu email y contraseña.';
  if (
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  )
    return 'Ingresá un email válido.';
  if (password.length > 72)
    return 'La contraseña no puede superar los 72 caracteres.';
  return null;
}

export function validateRegistration(input: Registration): string | null {
  const name = input.name.trim();
  if (name.length < 2 || name.length > 50)
    return 'El nombre debe tener entre 2 y 50 caracteres.';
  const loginError = validateLogin(input.email, input.password);
  if (loginError) return loginError;
  if (input.password.length < 8)
    return 'La contraseña debe tener al menos 8 caracteres.';
  return null;
}
