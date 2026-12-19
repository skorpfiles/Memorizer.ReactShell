import React from 'react'
import QuestionButton from './QuestionButton.js';
import closeIcon from '../Icons/close.png';
import deleteIcon from '../Icons/delete.png';
import saveIcon from '../Icons/floppy_save_guardar.png';
import addIcon from '../Icons/add.png';
import TextareaAutosize from 'react-textarea-autosize';
import TypedAnswer from './TypedAnswer.js';
import AddTypedAnswerButton from './AddTypedAnswerButton'
import Label from './Label.js';
import AddLabelControl from './AddLabelControl.js';
import MarkdownTextEditor from './MarkdownTextEditor.js';
import AttachedImage from './AttachedImage.js';
import { findQuestionImageIds } from '../../MarkdownImages';

class QuestionInEditMode extends React.Component {
    constructor(props) {
        super(props);
        this.setMouseOnTypedAnswerFlag = this.setMouseOnTypedAnswerFlag.bind(this);
        this.state = {
            selectedTypedAnswerId: null
        }
    }

    async componentDidMount() {
        this.props.restoreScrollPosition();
    }

    setMouseOnTypedAnswerFlag(typedAnswerId) {
        this.setState({ selectedTypedAnswerId: typedAnswerId });
    }

    render() {
        const imageIds = findQuestionImageIds(this.props.item);
        return (
            <div style={{ display: "table", width: "100%", margin: "10px 0px", backgroundColor: "white", fontFamily: "Open Sans, sans-serif" }}>
                <div style={{ display: "table-row", fontSize: "1.5em", backgroundColor: "#E6E6FA" }}>
                    <div style={{ display: "table-cell", padding: "10px" }}>
                        <MarkdownTextEditor
                            id="questionText"
                            text={this.props.item.text}
                            isMarkdown={this.props.item.textIsMarkdown}
                            images={this.props.images}
                            handleTextChange={this.props.handleQuestionTextChange}
                            handleIsMarkdownChange={this.props.handleQuestionTextIsMarkdownChange}
                            handleImageError={this.props.handleImageError}
                            attachImages={this.props.attachImages}
                            placeholder="Type the question."
                        >
                            <div style={{ display: "flex" }}>
                                <select name="questionType" id="questionType" style={{ margin: "0 10px", height: "30px" }} value={this.props.item.type} onChange={(event) => this.props.handleQuestionTypeChange(event)}>
                                    <option value="task">Task</option>
                                    <option value="untypedAnswer">Untyped answer</option>
                                    <option value="typedAnswers">Typed answers</option>
                                    <option value="untypedAndTypedAnswers">Untyped and typed answers</option>
                                </select>
                                <QuestionButton itemId={this.props.item.id} icon={saveIcon} altText="save" buttonKey="save" doAction={() => this.props.saveEditingQuestion()} />
                                <QuestionButton itemId={this.props.item.id} icon={deleteIcon} altText="delete" buttonKey="delete" doAction={() => this.props.deleteQuestion(this.props.item.id)} />
                                <QuestionButton itemId={this.props.item.id} icon={closeIcon} altText="close" buttonKey="close" doAction={() => this.props.cancelEdit()} />
                            </div>
                        </MarkdownTextEditor>
                        {this.props.isSaving && (
                            <div style={{ marginTop: "5px", fontSize: "1rem" }}>Saving...</div>
                        )}
                        {this.props.errorText && (
                            <div role="alert" style={{ marginTop: "5px", fontSize: "1rem", color: "#b22222" }}>{this.props.errorText}</div>
                        )}
                    </div>
                </div>
                {(this.props.item.type != "task") && (
                    <div style={{ display: "table-row" }}>
                        <div style={{ display: "table-cell", padding: "10px 0" }}>
                            <div style={{ display: "table", width:"100%" }}>
                                {(this.props.item.type == "untypedAnswer" || this.props.item.type == "untypedAndTypedAnswers") && (
                                    <div style={{ display: "table-row" }}>
                                        <div style={{ display: "table-cell", padding: "0 10px" }} >
                                            <MarkdownTextEditor
                                                id="untypedAnswer"
                                                text={this.props.item.untypedAnswer}
                                                isMarkdown={this.props.item.untypedAnswerIsMarkdown}
                                                images={this.props.images}
                                                handleTextChange={this.props.handleQuestionUntypedAnswerChange}
                                                handleIsMarkdownChange={this.props.handleQuestionUntypedAnswerIsMarkdownChange}
                                                handleImageError={this.props.handleImageError}
                                                attachImages={this.props.attachImages}
                                                placeholder="Type the untyped answer."
                                            />
                                        </div>
                                    </div>
                                )}
                                {(this.props.item.type == "untypedAndTypedAnswers") && (
                                    <div style={{ display: "table-row" }}>
                                        <div style={{ display: "table-cell", padding: "5px 0" }}></div>
                                    </div>
                                )}
                                {(this.props.item.type == "typedAnswers" || this.props.item.type == "untypedAndTypedAnswers") && (
                                    <div style={{ display: "table-row" }}>
                                        <div style={{ display: "table-cell", padding: "0 5px" }} >
                                            <div style={{ display: "flex", flexWrap: "wrap", rowGap: "5px" }}>
                                                {this.props.item.typedAnswers.map(ans =>
                                                (
                                                    <TypedAnswer
                                                        key={ans.id}
                                                        id={ans.id}
                                                        text={ans.text}
                                                        isInEditorMode={true}
                                                        deleteTypedAnswer={this.props.deleteTypedAnswer}
                                                    />
                                                )
                                                )}
                                                <AddTypedAnswerButton
                                                    addTypedAnswer={this.props.addTypedAnswer}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
                <div style={{ display: "table-row", backgroundColor: "#E6E6FA" }}>
                    <div style={{ display: "table-cell", padding: "10px", fontSize: "1em" }}>
                        <div style={{ display: "table", width: "100%" }}>
                            <div style={{ display: "table-row" }}>
                                <div style={{ display: "flex", columnGap: "5px", verticalAlign: "center", alignItems: "stretch" }}>
                                    <div>
                                        <label>Reference:</label>
                                    </div>
                                    <div style={{ flexBasis: "auto", width: "100%" }}>
                                        <TextareaAutosize
                                            style={{ width: "100%", resize: "none", overflow: "hidden", fontFamily: "Arial" }}
                                            id="reference"
                                            name="reference"
                                            value={this.props.item.reference}
                                            onChange={(event) => this.props.handleReferenceChange(event)}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: "table-row" }}>
                                <div style={{ width: "100%", display: "flex", flexWrap: "wrap", verticalAlign: "center", alignItems: "baseline", columnGap: "10px", padding: "10px 0 10px 0" }}>
                                    <div>
                                        <input type="checkbox" id="questionEnabled" checked={this.props.item.enabled} onChange={this.props.handleEnabledCheckboxChange} />
                                        <label>Enabled</label>
                                    </div>
                                    <div>
                                        <label>ETT:</label>
                                        <input type="number" style={{ width: "100px" }} id="estimatedTrainingTime" value={this.props.item.estimatedTrainingTimeSeconds} onChange={this.props.handleEttChange} />
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: "table-row" }}>
                                <div style={{ width: "100%", display: "flex", flexWrap: "wrap", verticalAlign: "center", alignItems: "baseline", columnGap: "10px", padding: "0 0 5px 0" }}>
                                    <label>Labels:</label>
                                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", rowGap: "5px" }}>
                                        {this.props.item.labels?.map(label => (
                                            <Label
                                                key={label}
                                                labelName={label}
                                                deleteLabel={this.props.deleteLabel}
                                            />
                                        ))}
                                        <AddLabelControl
                                            labelsForQuestionnaire={this.props.labelsForQuestionnaire}
                                            currentLabels={this.props.item.labels}
                                            addLabel={this.props.addLabel}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div style={{ display: "table-row" }}>
                                <div style={{ width: "100%", display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: "10px", padding: "5px 0" }}>
                                    <label>Images:</label>
                                    {imageIds.length > 0
                                        ? (
                                            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "stretch", rowGap: "5px" }}>
                                                {imageIds.map(imageId => (
                                                    <AttachedImage
                                                        key={imageId}
                                                        id={imageId}
                                                        image={this.props.images[imageId]}
                                                        deleteImage={this.props.deleteImage}
                                                        handleImageError={this.props.handleImageError}
                                                    />
                                                ))}
                                            </div>
                                        )
                                        : (<span style={{ color: "gray" }}>No images</span>)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        )
    }
}

export default QuestionInEditMode;