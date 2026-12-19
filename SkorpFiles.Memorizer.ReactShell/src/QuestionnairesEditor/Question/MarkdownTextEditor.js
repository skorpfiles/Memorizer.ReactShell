import React from 'react';
import TextareaAutosize from 'react-textarea-autosize';
import MarkdownText from '../../MarkdownText.jsx';
import { SupportedImageTypes } from '../../MarkdownImages';
import attachImageIcon from '../Icons/attach_image.svg';
import MarkdownTextEditorCss from './MarkdownTextEditor.module.css';

class MarkdownTextEditor extends React.Component {
    constructor(props) {
        super(props);
        this.handleTextFocus = this.handleTextFocus.bind(this);
        this.handleBlur = this.handleBlur.bind(this);
        this.handlePaste = this.handlePaste.bind(this);
        this.handleAttachImageClick = this.handleAttachImageClick.bind(this);
        this.handleFileChoosing = this.handleFileChoosing.bind(this);
        this.textareaRef = React.createRef();
        this.toolbarRef = React.createRef();
        this.fileInputRef = React.createRef();
        this.cursorIsInText = false;
        this.insertionRange = null;
        this.cursorPositionToSet = null;
    }

    componentDidUpdate() {
        if (this.cursorPositionToSet != null) {
            const textarea = this.textareaRef.current;
            textarea.focus({ preventScroll: true });
            textarea.setSelectionRange(this.cursorPositionToSet, this.cursorPositionToSet);
            this.cursorPositionToSet = null;
        }
    }

    handleTextFocus() {
        this.cursorIsInText = true;
    }

    // Going from the text field to the toolbar doesn't count as leaving the text: the cursor position is still needed there.
    handleBlur(event) {
        const windowIsLeft = document.activeElement === event.target;
        if (!windowIsLeft && !this.toolbarRef.current.contains(event.relatedTarget))
            this.cursorIsInText = false;
    }

    getInsertionRange() {
        const textarea = this.textareaRef.current;
        return this.cursorIsInText
            ? { start: textarea.selectionStart, end: textarea.selectionEnd }
            : { start: textarea.value.length, end: textarea.value.length };
    }

    insertImages(files, range) {
        const code = this.props.attachImages(files);
        if (code !== '') {
            // Not this.props.text: the positions are counted in the textarea's value, where line breaks are normalized.
            const text = this.textareaRef.current.value;
            this.cursorPositionToSet = range.start + code.length;
            this.props.handleTextChange(text.slice(0, range.start) + code + text.slice(range.end));
        }
    }

    handlePaste(event) {
        if (!this.props.isMarkdown)
            return;

        // Office applications put a picture of the copied text to the clipboard too, but it is the text that is wanted then.
        const types = Array.from(event.clipboardData.types);
        if (types.includes("text/plain") && types.includes("text/html"))
            return;

        const images = Array.from(event.clipboardData.files).filter(file => file.type.startsWith("image/"));
        if (images.length > 0) {
            event.preventDefault();
            this.insertImages(images, this.getInsertionRange());
        }
    }

    handleAttachImageClick() {
        this.insertionRange = this.getInsertionRange();
        this.fileInputRef.current.click();
    }

    handleFileChoosing(event) {
        const files = Array.from(event.target.files);
        // Otherwise choosing the same file again wouldn't raise the event.
        event.target.value = '';
        if (files.length > 0)
            this.insertImages(files, this.insertionRange);
    }

    render() {
        return (
            <div>
                <div style={{ width: "100%", display: "flex" }} >
                    <div style={{ flex: "1 0 auto" }} >
                        <TextareaAutosize
                            ref={this.textareaRef}
                            style={{ display: "block", width: "100%", border: "none", outline: "none", resize: "none", backgroundColor: "transparent", overflow: "hidden", fontSize: "1em", fontFamily: "Open Sans, sans-serif" }}
                            id={this.props.id}
                            name={this.props.id}
                            value={this.props.text}
                            onChange={(event) => this.props.handleTextChange(event.target.value)}
                            onFocus={this.handleTextFocus}
                            onBlur={this.handleBlur}
                            onPaste={this.handlePaste}
                            placeholder={this.props.placeholder}
                        />
                    </div>
                    <div>
                        {this.props.children}
                        {/* Not all browsers focus a clicked button, so clicking here just leaves the focus where it is. */}
                        <div
                            ref={this.toolbarRef}
                            className={MarkdownTextEditorCss.Toolbar}
                            onMouseDown={(event) => event.preventDefault()}
                            onBlur={this.handleBlur}
                        >
                            <label title="Support Markdown text">
                                <input
                                    type="checkbox"
                                    id={this.props.id + "IsMarkdown"}
                                    checked={this.props.isMarkdown}
                                    onChange={this.props.handleIsMarkdownChange}
                                />
                                Markdown
                            </label>
                            <button
                                type="button"
                                className={MarkdownTextEditorCss.AttachImageButton}
                                title="Attach an image"
                                disabled={!this.props.isMarkdown}
                                onClick={this.handleAttachImageClick}
                            >
                                <img src={attachImageIcon} alt="" width="16px" />
                            </button>
                            <input
                                ref={this.fileInputRef}
                                type="file"
                                accept={SupportedImageTypes.join(",")}
                                style={{ display: "none" }}
                                onChange={this.handleFileChoosing}
                            />
                        </div>
                    </div>
                </div>
                {this.props.isMarkdown && (
                    <div className={MarkdownTextEditorCss.Preview}>
                        <div className={MarkdownTextEditorCss.PreviewCaption}>Preview</div>
                        <MarkdownText
                            text={this.props.text}
                            images={this.props.images}
                            handleImageError={this.props.handleImageError}
                        />
                    </div>
                )}
            </div>
        )
    }
}

export default MarkdownTextEditor;
