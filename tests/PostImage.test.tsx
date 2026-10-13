import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PostImage } from '../src/features/feed/PostImage';

const mockLoadImage = jest.fn<() => Promise<string>>();
const mockInvalidate = jest.fn();
jest.mock('../src/data/imageCache', () => ({
  loadImage: (...args: unknown[]) => mockLoadImage(...(args as [])),
  invalidateImage: (...args: unknown[]) => mockInvalidate(...args),
}));
const image = { refS3: 'uploads/u1/image', contentType: 'image/png' };
beforeEach(() => {
  mockLoadImage.mockReset();
  mockInvalidate.mockReset();
});
describe('imágenes remotas', () => {
  it('muestra errores y permite reintentar la descarga', async () => {
    mockLoadImage
      .mockRejectedValueOnce(new Error('No se pudo descargar'))
      .mockResolvedValueOnce('file:///cache/image.png');
    const screen = await render(<PostImage image={image} authorName="Ana" />);
    await waitFor(() =>
      expect(screen.getByText('No se pudo descargar')).toBeTruthy(),
    );
    await fireEvent.press(screen.getByLabelText('Reintentar imagen'));
    await waitFor(() =>
      expect(
        screen.getByLabelText('Imagen del posteo de Ana').props.source.uri,
      ).toBe('file:///cache/image.png'),
    );
    expect(mockInvalidate).toHaveBeenCalledWith(image.refS3);
  });
});
