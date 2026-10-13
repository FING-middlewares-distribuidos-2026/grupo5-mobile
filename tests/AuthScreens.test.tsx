import { fireEvent, render, waitFor } from '@testing-library/react-native';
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
