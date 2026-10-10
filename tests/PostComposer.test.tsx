import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PostComposer } from '../src/features/feed/PostComposer';

const mockPublish = jest.fn(async () => undefined);

jest.mock('../src/features/social/SocialProvider', () => ({
  useSocial: () => ({
    user: { id: 'alex', nick: 'alex', name: 'Alex Demo', avatarUri: null },
    publish: mockPublish,
  }),
}));

jest.mock('../src/data/imageLibrary', () => ({
  chooseImage: jest.fn(),
  persistImage: jest.fn(),
}));

describe('editor de posteos', () => {
  beforeEach(() => {
    mockPublish.mockClear();
  });

  it('muestra el exceso de caracteres e impide publicarlo', async () => {
    const screen = await render(<PostComposer />);
    await fireEvent.changeText(
      screen.getByLabelText('Escribí tu posteo'),
      'a'.repeat(501),
    );
    expect(
      screen.getByText(
        'Te excediste del límite de 500 caracteres en el posteo.',
      ),
    ).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Publicar'));
    expect(mockPublish).not.toHaveBeenCalled();
  });

  it('publica exactamente 500 caracteres y limpia el borrador', async () => {
    const screen = await render(<PostComposer />);
    await fireEvent.changeText(
      screen.getByLabelText('Escribí tu posteo'),
      'a'.repeat(500),
    );
    await fireEvent.press(screen.getByLabelText('Publicar'));
    await waitFor(() =>
      expect(mockPublish).toHaveBeenCalledWith({
        text: 'a'.repeat(500),
        imageUri: null,
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText('Escribí tu posteo').props.value).toBe(''),
    );
  });
});
