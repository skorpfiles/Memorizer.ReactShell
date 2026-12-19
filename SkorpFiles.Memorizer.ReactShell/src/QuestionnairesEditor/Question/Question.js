import React from 'react';
import QuestionInDisplayMode from './QuestionInDisplayMode'
import QuestionInEditMode from './QuestionInEditMode.js';

class Question extends React.Component {
    constructor(props) {
        super(props);
    }

    render() {
        let result;

        if (!this.props.isInEditorMode) {
            result = (
                <QuestionInDisplayMode
                    item={this.props.item}
                    images={this.props.images}
                    handleImageError={this.props.handleImageError}
                    controlsBlocked={this.props.controlsBlocked}
                    startEditingQuestion={this.props.startEditingQuestion}
                    saveScrollPosition={this.props.saveScrollPosition}
                    restoreScrollPosition={this.props.restoreScrollPosition}
                />
            );
        }
        else {
            result = (
                <QuestionInEditMode
                    item={this.props.item}
                    images={this.props.images}
                    handleImageError={this.props.handleImageError}
                    isSaving={this.props.isSaving}
                    errorText={this.props.errorText}
                    cancelEdit={this.props.cancelEdit}
                    handleQuestionTextChange={this.props.handleQuestionTextChange}
                    handleQuestionTextIsMarkdownChange={this.props.handleQuestionTextIsMarkdownChange}
                    handleQuestionUntypedAnswerChange={this.props.handleQuestionUntypedAnswerChange}
                    handleQuestionUntypedAnswerIsMarkdownChange={this.props.handleQuestionUntypedAnswerIsMarkdownChange}
                    attachImages={this.props.attachImages}
                    deleteImage={this.props.deleteImage}
                    handleQuestionTypeChange={this.props.handleQuestionTypeChange}
                    handleReferenceChange={this.props.handleReferenceChange}
                    handleEnabledCheckboxChange={this.props.handleEnabledCheckboxChange}
                    handleEttChange={this.props.handleEttChange}
                    saveEditingQuestion={this.props.saveEditingQuestion}
                    addTypedAnswer={this.props.addTypedAnswer}
                    deleteTypedAnswer={this.props.deleteTypedAnswer}
                    addLabel={this.props.addLabel}
                    deleteLabel={this.props.deleteLabel}
                    labelsForQuestionnaire={this.props.labelsForQuestionnaire}
                    deleteQuestion={this.props.deleteQuestion}
                    saveScrollPosition={this.props.saveScrollPosition}
                    restoreScrollPosition={this.props.restoreScrollPosition}
                />
            );
        }
        return result;
    }
}

export default Question;