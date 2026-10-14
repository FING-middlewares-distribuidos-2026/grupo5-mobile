import { describe, expect, it } from '@jest/globals';
import {
  validateLogin,
  validateRegistration,
} from '../src/domain/authValidation';
import {
  countPostCharacters,
  validatePost,
} from '../src/domain/postValidation';

describe('validación compatible con el backend', () => {
  it('valida email, nombre y longitud de contraseña', () => {
    expect(validateLogin('nick', 'password')).toContain('email válido');
    expect(validateLogin('ana@example.com', '')).toContain('contraseña');
    expect(
      validateRegistration({
        name: 'A',
        email: 'ana@example.com',
        password: 'password',
      }),
    ).toContain('nombre');
    expect(
      validateRegistration({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'short',
      }),
    ).toContain('8 caracteres');
    expect(
      validateRegistration({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'x'.repeat(73),
      }),
    ).toContain('72');
    expect(
      validateRegistration({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'password',
      }),
    ).toBeNull();
  });
  it('respeta el límite Spring de 500 unidades UTF-16 y permite imagen sola', () => {
    expect(countPostCharacters('😀')).toBe(2);
    expect(validatePost({ text: '😀'.repeat(250), imageUri: null })).toBeNull();
    expect(validatePost({ text: '😀'.repeat(251), imageUri: null })).toContain(
      '500',
    );
    expect(validatePost({ text: ' ', imageUri: null })).toContain('Escribí');
    expect(
      validatePost({ text: '', imageUri: 'file:///photo.png' }),
    ).toBeNull();
  });
});
