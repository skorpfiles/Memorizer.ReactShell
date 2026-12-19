import React from 'react';
import { isImageLinkExpired } from './MarkdownImages';
import UploadedImageCss from './UploadedImage.module.css';

/** Shows an uploaded image, and a skeleton in its place until the link to it is received and the file is loaded. */
class UploadedImage extends React.Component {
    constructor(props) {
        super(props);
        this.handleLoad = this.handleLoad.bind(this);
        this.handleError = this.handleError.bind(this);
        this.state = {
            isLoaded: false,
            failedUrl: null
        };
    }

    handleLoad() {
        this.setState({ isLoaded: true });
    }

    handleError() {
        // If the link has just expired, a new one is coming, so the skeleton stays.
        if (!isImageLinkExpired(this.props.image))
            this.setState({ failedUrl: this.props.image.url });
        this.props.handleImageError?.();
    }

    render() {
        const { image, alt, title, className, skeletonClassName } = this.props;

        if (image === undefined)
            return (<span role="img" aria-label="Loading the image" className={`${UploadedImageCss.Skeleton} ${skeletonClassName ?? UploadedImageCss.UnknownSize}`} />);

        if (image.url == null || image.url === this.state.failedUrl)
            return (<span className={UploadedImageCss.Unavailable}>The image is not available{alt ? `: ${alt}` : ''}</span>);

        // The width and height make the browser reserve the right place for the image before it is loaded.
        return (
            <img
                className={this.state.isLoaded ? className : `${className ?? ''} ${UploadedImageCss.Skeleton} ${skeletonClassName ?? ''}`}
                src={image.url}
                alt={alt}
                title={title}
                width={image.width}
                height={image.height}
                onLoad={this.handleLoad}
                onError={this.handleError}
            />
        );
    }
}

export default UploadedImage;
