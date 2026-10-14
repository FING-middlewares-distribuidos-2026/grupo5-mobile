import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import LoginScreen from '../src/app/login';
import RegisterScreen from '../src/app/register';
import type { Registration } from '../src/domain/social';

const mockLogin = jest.fn<(email: string, password: string) => Promise<void>>();
const mockRegister = jest.fn<(input: Registration) => Promise<void>>();
const mockPush = jest.fn();
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  Redirect: () => null,
  router: {
    push: (...args: unknown[]) => mockPush(...args),
    replace: (...args: unknown[]) => mockReplace(...args),
  },
}));
jest.mock('../src/features/social/SocialProvider', () => ({
  useSocial: () => ({ user: null, login: mockLogin, register: mockRegister }),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
}));
beforeEach(() => {
  mockLogin.mockReset();
  mockRegister.mockReset();
  mockPush.mockClear();
  mockReplace.mockClear();
});
describe('pantallas de autenticación', () => {
  it.each([
    { Screen: LoginScreen, button: 'Entrar', registration: false },
    { Screen: RegisterScreen, button: 'Crear cuenta', registration: true },
  ])(
    '$button permite mostrar y ocultar la contraseña conservando las credenciales',
    async ({ Screen, button, registration }) => {
      mockLogin.mockResolvedValueOnce(undefined);
      mockRegister.mockResolvedValueOnce(undefined);
      const screen = await render(<Screen />);
      expect(screen.getByText('Twitter')).toBeTruthy();
      if (registration) {
        await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana');
      }
      await fireEvent.changeText(
        screen.getByLabelText('Email'),
        'ana@example.com',
      );
      await fireEvent.changeText(
        screen.getByLabelText('Contraseña'),
        'password123',
      );
      expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(
        true,
      );
      await fireEvent.press(screen.getByLabelText('Mostrar contraseña'));
      expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(
        false,
      );
      expect(screen.getByLabelText('Contraseña').props.value).toBe(
        'password123',
      );
      await fireEvent.press(screen.getByLabelText('Ocultar contraseña'));
      expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(
        true,
      );
      expect(screen.getByLabelText('Contraseña').props.value).toBe(
        'password123',
      );
      await fireEvent.press(screen.getByLabelText(button));
      if (registration) {
        expect(mockRegister).toHaveBeenCalledWith({
          name: 'Ana',
          email: 'ana@example.com',
          password: 'password123',
        });
      } else {
        expect(mockLogin).toHaveBeenCalledWith(
          'ana@example.com',
          'password123',
        );
      }
    },
  );

  it.each([
    { Screen: LoginScreen, button: 'Entrar', registration: false },
    { Screen: RegisterScreen, button: 'Crear cuenta', registration: true },
  ])(
    '$button bloquea el campo y el control de visibilidad mientras espera la API',
    async ({ Screen, button, registration }) => {
      let finish!: () => void;
      const pending = new Promise<void>((resolve) => {
        finish = resolve;
      });
      mockLogin.mockReturnValueOnce(pending);
      mockRegister.mockReturnValueOnce(pending);
      const screen = await render(<Screen />);
      if (registration) {
        await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana');
      }
      await fireEvent.changeText(
        screen.getByLabelText('Email'),
        'ana@example.com',
      );
      await fireEvent.changeText(
        screen.getByLabelText('Contraseña'),
        'password',
      );
      await fireEvent.press(screen.getByLabelText(button));
      expect(screen.getByLabelText('Contraseña').props.editable).toBe(false);
      expect(
        screen.getByLabelText('Mostrar contraseña').props.accessibilityState,
      ).toEqual({ disabled: true });
      await fireEvent.press(screen.getByLabelText('Mostrar contraseña'));
      expect(screen.getByLabelText('Contraseña').props.secureTextEntry).toBe(
        true,
      );
      await act(async () => finish());
      expect(screen.getByLabelText('Contraseña').props.editable).toBe(true);
    },
  );

  it('ingresa con email y comunica credenciales incorrectas', async () => {
    mockLogin.mockRejectedValueOnce(
      new Error('Email o contraseña incorrectos.'),
    );
    const screen = await render(<LoginScreen />);
    expect(screen.getByText('Iniciar sesión')).toBeTruthy();
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ana@example.com',
    );
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'password');
    await fireEvent.press(screen.getByLabelText('Entrar'));
    await waitFor(() =>
      expect(screen.getByText('Email o contraseña incorrectos.')).toBeTruthy(),
    );
    expect(mockLogin).toHaveBeenCalledWith('ana@example.com', 'password');
    await fireEvent.press(screen.getByLabelText('Crear una cuenta'));
    expect(mockPush).toHaveBeenCalledWith('/register');
  });
  it('valida el registro antes de llamar a la API y envía nombre, email y contraseña', async () => {
    const screen = await render(<RegisterScreen />);
    await fireEvent.press(screen.getByLabelText('Crear cuenta'));
    expect(mockRegister).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana');
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ana@example.com',
    );
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'password');
    await fireEvent.press(screen.getByLabelText('Crear cuenta'));
    await waitFor(() =>
      expect(mockRegister).toHaveBeenCalledWith({
        name: 'Ana',
        email: 'ana@example.com',
        password: 'password',
      }),
    );
  });
  it('muestra email duplicado sin borrar los datos ingresados', async () => {
    mockRegister.mockRejectedValueOnce(
      new Error('Ya existe una cuenta con ese email.'),
    );
    const screen = await render(<RegisterScreen />);
    await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana');
    await fireEvent.changeText(
      screen.getByLabelText('Email'),
      'ana@example.com',
    );
    await fireEvent.changeText(screen.getByLabelText('Contraseña'), 'password');
    await fireEvent.press(screen.getByLabelText('Crear cuenta'));
    await waitFor(() =>
      expect(
        screen.getByText('Ya existe una cuenta con ese email.'),
      ).toBeTruthy(),
    );
    expect(screen.getByLabelText('Email').props.value).toBe('ana@example.com');
  });
});
