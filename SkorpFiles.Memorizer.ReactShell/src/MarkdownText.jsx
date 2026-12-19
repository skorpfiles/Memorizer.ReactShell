import React from 'react';
import Markdown, { defaultUrlTransform } from 'react-markdown';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import { getImageIdFromUrl } from './MarkdownImages';
import UploadedImage from './UploadedImage';
import MarkdownTextCss from './MarkdownText.module.css';

// Single line breaks are kept, as in plain texts.
const remarkPlugins = [remarkGfm, remarkBreaks];

// The default transformation drops URLs with unknown schemes, including the "img:" one.
function transformUrl(url, key) {
    return key === "src" && getImageIdFromUrl(url) != null ? url : defaultUrlTransform(url);
}

// It is a pure component because all the questions are rendered again on every change in the edited one.
class MarkdownText extends React.PureComponent {
    constructor(props) {
        super(props);
        // The same object on every render: otherwise React would create all the images and links anew.
        this.components = {
            img: this.renderImage.bind(this),
            a: this.renderLink.bind(this)
        };
    }

    renderImage({ src, alt, title }) {
        const imageId = getImageIdFromUrl(src);
        if (imageId == null)
            return (<img src={src} alt={alt} title={title} />);

        return (
            <UploadedImage
                key={imageId}
                image={this.props.images?.[imageId]}
                alt={alt}
                title={title}
                handleImageError={() => this.props.handleImageError?.(imageId)}
            />
        );
    }

    renderLink({ href, title, children }) {
        return (<a href={href} title={title} target="_blank" rel="noopener noreferrer">{children}</a>);
    }

    render() {
        return (
            <div className={MarkdownTextCss.MarkdownText}>
                <Markdown remarkPlugins={remarkPlugins} urlTransform={transformUrl} components={this.components}>
                    {this.props.text}
                </Markdown>
            </div>
        )
    }
}

export default MarkdownText;
