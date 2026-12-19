import { fireEvent, render, screen } from '@testing-library/react';
import UploadedImage from './UploadedImage';

const image = { url: "https://storage/1", width: 200, height: 100, expirationTime: new Date(Date.now() + 3600000).toISOString() };

test('shows a skeleton until the link is received and the file is loaded', () => {
    const { rerender } = render(<UploadedImage image={undefined} alt="map" />);
    expect(screen.getByLabelText("Loading the image")).toHaveClass("Skeleton");

    rerender(<UploadedImage image={image} alt="map" />);
    const element = screen.getByAltText("map");
    expect(element).toHaveClass("Skeleton");
    expect(element).toHaveAttribute("width", "200");

    fireEvent.load(element);
    expect(element).not.toHaveClass("Skeleton");
});

test('reports an image that is not available or cannot be loaded', () => {
    const { rerender } = render(<UploadedImage image={{ url: null }} alt="map" />);
    expect(screen.getByText("The image is not available: map")).toBeInTheDocument();

    rerender(<UploadedImage image={image} alt="map" />);
    fireEvent.error(screen.getByAltText("map"));
    expect(screen.getByText("The image is not available: map")).toBeInTheDocument();
});

test('keeps the skeleton while an expired link is being renewed', () => {
    const handleImageError = jest.fn();
    render(<UploadedImage image={{ ...image, expirationTime: new Date(Date.now() - 1000).toISOString() }} alt="map" handleImageError={handleImageError} />);
    fireEvent.error(screen.getByAltText("map"));
    expect(handleImageError).toHaveBeenCalledTimes(1);
    expect(screen.getByAltText("map")).toHaveClass("Skeleton");
});
