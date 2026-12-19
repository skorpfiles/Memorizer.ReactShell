import React from 'react';
import deleteIcon from '../Icons/delete.png';
import UploadedImage from '../../UploadedImage.jsx';
import TypedAnswerSectionElement from './TypedAnswerSectionElement';
import AttachedImageCss from './AttachedImage.module.css';

class AttachedImage extends React.Component {
    render() {
        return (
            <TypedAnswerSectionElement>
                <div className={AttachedImageCss.AttachedImage}>
                    <UploadedImage
                        image={this.props.image}
                        alt=""
                        className={AttachedImageCss.Thumbnail}
                        skeletonClassName={AttachedImageCss.ThumbnailSkeleton}
                        handleImageError={() => this.props.handleImageError(this.props.id)}
                    />
                    <button type="button" className={AttachedImageCss.DeleteButton} title="Delete the image" onClick={() => this.props.deleteImage(this.props.id)}>
                        <img src={deleteIcon} alt="" width="12px" />
                    </button>
                </div>
            </TypedAnswerSectionElement>
        )
    }
}

export default AttachedImage;
