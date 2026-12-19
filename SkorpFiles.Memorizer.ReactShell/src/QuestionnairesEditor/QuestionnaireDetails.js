import React from 'react';
import { CallApi, GetErrorText } from '../GlobalUtilities';
import { MaxImagesCountInLinksRequest, createImageCode, findImageIds, findQuestionImageIds, getImageFileError, isImageLinkExpired, removeImage, replaceImageId } from '../MarkdownImages';
import Question from './Question/Question.js';
import { v4 as uuidv4 } from 'uuid';
import QuestionnaireToolsPanel from './QuestionnaireToolsPanel';

class QuestionnairesDetails extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            questions: null,
            questionsBeforeFiltering: null,
            questionsIsLoading: true,
            questionsIsLoaded: false,
            questionsLoadedError: false,
            questionsLoadingErrorText: '',
            labelsForQuestionnaire: [],
            selectedLabelsForQuestionnaire: [],
            questionWithChanges: null,
            editingQuestionId: null,
            editingQuestionError: false,
            editingQuestionErrorText: '',
            editingQuestionIsSaving: false,
            addingQuestionEnabled: false,
            addingQuestionLastType: "task",
            addingQuestionLastEstimatedTrainingTimeSeconds: 5,
            addingQuestionLastTextIsMarkdown: false,
            addingQuestionLastUntypedAnswerIsMarkdown: false,
            // The images used in the texts, by their IDs. An image without a URL isn't available to the user.
            // An image with a file is attached to the edited question, but not uploaded yet: until then it has a temporary ID.
            images: {}
        };
        this.loadingImageIds = new Set();
        this.cancelQuestionToEdit = this.cancelQuestionToEdit.bind(this);
        this.addTypedAnswer = this.addTypedAnswer.bind(this);
        this.deleteTypedAnswer = this.deleteTypedAnswer.bind(this);
        this.addLabel = this.addLabel.bind(this);
        this.deleteLabel = this.deleteLabel.bind(this);
        this.handleEnabledCheckboxChange = this.handleEnabledCheckboxChange.bind(this);
        this.handleEttChange = this.handleEttChange.bind(this);
        this.handleReferenceChange = this.handleReferenceChange.bind(this);
        this.handleQuestionTypeChange = this.handleQuestionTypeChange.bind(this);
        this.handleQuestionTextChange = this.handleQuestionTextChange.bind(this);
        this.handleQuestionTextIsMarkdownChange = this.handleQuestionTextIsMarkdownChange.bind(this);
        this.handleQuestionUntypedAnswerChange = this.handleQuestionUntypedAnswerChange.bind(this);
        this.handleQuestionUntypedAnswerIsMarkdownChange = this.handleQuestionUntypedAnswerIsMarkdownChange.bind(this);
        this.handleImageError = this.handleImageError.bind(this);
        this.attachImages = this.attachImages.bind(this);
        this.deleteImage = this.deleteImage.bind(this);
        this.handleLabelChoosing = this.handleLabelChoosing.bind(this);
        this.startEditingQuestion = this.startEditingQuestion.bind(this);
        this.saveEditingQuestion = this.saveEditingQuestion.bind(this);
        this.startAddingQuestion = this.startAddingQuestion.bind(this);
        this.deleteQuestion = this.deleteQuestion.bind(this);
    }

    async componentDidMount() {
        await this.refresh();
    }

    async componentDidUpdate(prevProps, prevState) {
        // The user can type or paste the code of an image that is already uploaded.
        if (this.state.editingQuestionId !== null && this.state.questionWithChanges !== prevState.questionWithChanges)
            this.loadImageLinks(findQuestionImageIds(this.state.questionWithChanges));

        if (this.props.currentItem.id !== prevProps.currentItem.id) {
            this.setState({
                questions: null,
                questionsBeforeFiltering: null,
                questionsIsLoading: true,
                questionsIsLoaded: false,
                questionsLoadedError: false,
                questionsLoadingErrorText: ''
            });
            await this.refresh();
            this.props.restoreScrollPosition();
        }            
    }

    async refresh() {
        try {
            const responses = await Promise.allSettled([
                CallApi("/Repository/Questions?questionnaireId=" + this.props.currentItem.id + "&sortField=addedTime&sortDirection=descending&pageNumber=1&pageSize=1000", "GET", this.props.accessToken),
                CallApi("/Repository/Questionnaire/" + this.props.currentItem.id + "?includeLabelsList=true", "GET", this.props.accessToken)
            ]);

            if (responses.every(resp => resp.value.ok)) {
                const questionsResult = await responses[0].value.json();
                const questionnaireResult = await responses[1].value.json();

                this.setState({
                    questions: questionsResult.questions,
                    questionsBeforeFiltering: questionsResult.questions,
                    questionsIsLoading: false,
                    questionsIsLoaded: true,
                    questionsLoadedError: false,
                    questionsLoadingErrorText: '',
                    labelsForQuestionnaire: questionnaireResult.labelsForQuestionnaire,
                    selectedLabelsForQuestionnaire: []
                });

                // Not awaited: the questions are shown at once, with skeletons in place of the images.
                this.loadImageLinks(questionsResult.questions.flatMap(findQuestionImageIds), true);
            }
            else {
                const resp = await responses.filter(resp => resp.status === "rejected")[0];
                const result = resp.value.json();

                this.setState({
                    questions: null,
                    questionsBeforeFiltering: null,
                    questionsIsLoading: false,
                    questionsIsLoaded: false,
                    questionsLoadedError: true,
                    questionsLoadingErrorText: `${resp.value.status} ${result.errorText}`
                });
            }
        }
        catch (error) {
            console.log(error);
            this.setState({
                questions: null,
                questionsBeforeFiltering: null,
                questionsIsLoading: false,
                questionsIsLoaded: false,
                questionsLoadedError: true,
                questionsLoadingErrorText: "Error: Unable to get questionnaire details."
            });
        }
    }

    render() {
        const addQuestion = (
            <QuestionnaireToolsPanel
                startAddingQuestion={this.startAddingQuestion}
                deleteQuestionnaire={this.deleteCurrentQuestionnaire}
                canBeEdited={this.props.currentItem.ownerId === this.props.userId}
                labelsForQuestionnaire={this.state.labelsForQuestionnaire}
                selectedLabels={this.state.selectedLabelsForQuestionnaire}
                handleLabelChoosing={this.handleLabelChoosing}
            />
        )
        let questionsField;
        if (this.state.questionsIsLoading)
            questionsField = (<label style={{ color: "white" }}>Loading...</label>);
        else if (this.state.questionsIsLoaded) {
            if (this.state.questions.length !== 0) {
                questionsField = (
                    <div>
                        {addQuestion}
                        {this.state.questions.map(item =>
                        (
                            <Question
                                key={item.id}
                                item={this.state.editingQuestionId !== item.id ? item : this.state.questionWithChanges}
                                images={this.state.images}
                                handleImageError={this.handleImageError}
                                isSaving={this.state.editingQuestionIsSaving}
                                errorText={this.state.editingQuestionErrorText}
                                controlsBlocked={this.props.isInEditorMode}
                                isInEditorMode={this.state.editingQuestionId === item.id}
                                startEditingQuestion={this.startEditingQuestion}
                                cancelEdit={this.cancelQuestionToEdit}
                                handleQuestionTextChange={this.handleQuestionTextChange}
                                handleQuestionTextIsMarkdownChange={this.handleQuestionTextIsMarkdownChange}
                                handleQuestionUntypedAnswerChange={this.handleQuestionUntypedAnswerChange}
                                handleQuestionUntypedAnswerIsMarkdownChange={this.handleQuestionUntypedAnswerIsMarkdownChange}
                                attachImages={this.attachImages}
                                deleteImage={this.deleteImage}
                                handleQuestionTypeChange={this.handleQuestionTypeChange}
                                handleReferenceChange={this.handleReferenceChange}
                                handleEnabledCheckboxChange={this.handleEnabledCheckboxChange}
                                handleEttChange={this.handleEttChange}
                                saveEditingQuestion={this.saveEditingQuestion}
                                addTypedAnswer={this.addTypedAnswer}
                                deleteTypedAnswer={this.deleteTypedAnswer}
                                addLabel={this.addLabel}
                                deleteLabel={this.deleteLabel}
                                labelsForQuestionnaire={this.state.labelsForQuestionnaire}
                                deleteQuestion={this.deleteQuestion}
                                saveScrollPosition={this.props.saveScrollPosition}
                                restoreScrollPosition={this.props.restoreScrollPosition}
                            />
                        ))}
                    </div>
                )
            }
            else {
                questionsField = (
                    <div>
                        {addQuestion}
                        <div>
                            <label style={{ color: "white" }}>No items.</label>
                        </div>
                    </div>
                );
            }
        }
        else if (this.state.questionsLoadedError)
            questionsField = (<label style={{ color: "white" }}>{this.state.questionsLoadingErrorText}</label>);

        return (
            <div>
                <div style={{ width: "100%", backgroundColor: "#191970", color: "white", fontSize: "2em", padding: "10px" }}  >
                {this.props.currentItem.name}
                </div>
                <div style={{ margin:"10px" }}>
                    {questionsField}
                </div>
            </div>);
    }

    cancelQuestionToEdit() {
        if (this.state.editingQuestionIsSaving)
            return;
        this.props.saveScrollPosition();
        if (this.state.addingQuestionEnabled && this.state.questionWithChanges!=null) {
            this.setState(prevState => ({
                questions: prevState.questions.filter(question => question.id != this.state.questionWithChanges.id)
            }));
        }
        this.props.setEditorMode(false);
        this.setState({
            editingQuestionId: null,
            editingQuestionError: false,
            editingQuestionErrorText: '',
            addingQuestionEnabled: false
        });
        this.forgetImagesToUpload();
    }

    async saveEditingQuestion() {
        if (this.state.editingQuestionIsSaving)
            return;

        try {
            this.props.saveScrollPosition();
            this.setState({
                editingQuestionIsSaving: true,
                editingQuestionError: false,
                editingQuestionErrorText: ''
            });

            const uploadingErrorText = await this.uploadAttachedImages();
            if (uploadingErrorText != null) {
                this.props.restoreScrollPosition();
                this.setState({
                    editingQuestionIsSaving: false,
                    editingQuestionError: true,
                    editingQuestionErrorText: uploadingErrorText
                });
                return;
            }

            const newItem = {
                id: this.state.questionWithChanges.id,
                type: this.state.questionWithChanges.type,
                text: this.state.questionWithChanges.text,
                textIsMarkdown: this.state.questionWithChanges.textIsMarkdown,
                untypedAnswer: this.state.questionWithChanges.untypedAnswer != '' ? this.state.questionWithChanges.untypedAnswer : null,
                untypedAnswerIsMarkdown: this.state.questionWithChanges.untypedAnswerIsMarkdown,
                typedAnswers: this.state.questionWithChanges.typedAnswers.map(typedAnswer => typedAnswer.text),
                estimatedTrainingTimeSeconds: this.state.questionWithChanges.estimatedTrainingTimeSeconds,
                enabled: this.state.questionWithChanges.enabled,
                reference: this.state.questionWithChanges.reference != '' ? this.state.questionWithChanges.reference : null,
                labels: this.state.questionWithChanges.labels
            };

            let body_editQuestion;

            if (this.state.addingQuestionEnabled) {
                body_editQuestion = {
                    questionnaireId: this.props.currentItem.id,
                    createdQuestions: [
                        newItem
                    ]
                }
            }
            else {
                body_editQuestion = {
                    questionnaireId: this.props.currentItem.id,
                    updatedQuestions: [
                        newItem
                    ]
                };
            }

            const response_editQuestion = await CallApi("/Repository/Questions", "POST", this.props.accessToken, JSON.stringify(body_editQuestion));


            if (response_editQuestion.ok) {
                this.props.setEditorMode(false);
                this.setState(prevState => ({
                    editingQuestionId: null,
                    editingQuestionIsSaving: false,
                    editingQuestionError: false,
                    editingQuestionErrorText: '',
                    addingQuestionEnabled: false,
                    addingQuestionLastType: prevState.questionWithChanges.type,
                    addingQuestionLastEstimatedTrainingTimeSeconds: prevState.questionWithChanges.estimatedTrainingTimeSeconds,
                    addingQuestionLastTextIsMarkdown: prevState.questionWithChanges.textIsMarkdown,
                    addingQuestionLastUntypedAnswerIsMarkdown: prevState.questionWithChanges.untypedAnswerIsMarkdown
                }));
                this.forgetImagesToUpload();
                await this.refresh();
            }
            else {
                this.props.restoreScrollPosition();
                const errorText = await GetErrorText(response_editQuestion);

                this.setState({
                    editingQuestionIsSaving: false,
                    editingQuestionError: true,
                    editingQuestionErrorText: `${response_editQuestion.status} ${errorText}`
                });
            }
        }
        catch(error) {
            console.log(error);
            this.setState({
                editingQuestionIsSaving: false,
                editingQuestionError: true,
                editingQuestionErrorText: "Error: Unable to save changes."
            });
        }
    }

    /**
     * Gets the links to the images by which the browser can show them. The links that are already known are not
     * requested again until they expire.
     */
    async loadImageLinks(imageIds, retryUnavailable = false) {
        const idsToLoad = [...new Set(imageIds)].filter(id => {
            const image = this.state.images[id];
            const isKnown = image != null
                && (image.url != null || !retryUnavailable)
                && !isImageLinkExpired(image);
            return !isKnown && !this.loadingImageIds.has(id);
        });

        const requests = [];
        for (let i = 0; i < idsToLoad.length; i += MaxImagesCountInLinksRequest)
            requests.push(this.requestImageLinks(idsToLoad.slice(i, i + MaxImagesCountInLinksRequest)));
        await Promise.all(requests);
    }

    async requestImageLinks(imageIds) {
        // The images that aren't available to the user are just absent in the response.
        const loadedImages = Object.fromEntries(imageIds.map(id => [id, { url: null }]));
        imageIds.forEach(id => this.loadingImageIds.add(id));
        try {
            const response = await CallApi("/Images/Links", "POST", this.props.accessToken, JSON.stringify({ imageIds }));
            if (response.ok) {
                const result = await response.json();
                result.images.forEach(image => { loadedImages[image.id] = image; });
            }
            else {
                console.log(`Unable to get image links: ${response.status} ${await GetErrorText(response)}`);
            }
        }
        catch (error) {
            console.log(error);
        }
        imageIds.forEach(id => this.loadingImageIds.delete(id));
        this.setState(prevState => ({
            images: { ...prevState.images, ...loadedImages }
        }));
    }

    handleImageError(imageId) {
        // Gets a new link if the current one has expired.
        this.loadImageLinks([imageId]);
    }

    /**
     * Attaches the images to the edited question. They are uploaded when the question is saved.
     * Returns the Markdown code to insert to the text, or an empty string if nothing is attached.
     */
    attachImages(files) {
        const errorTexts = files.map(getImageFileError).filter(errorText => errorText != null);
        this.setState({
            editingQuestionError: errorTexts.length > 0,
            editingQuestionErrorText: errorTexts.join(' ')
        });

        const attachedImages = files
            .filter(file => getImageFileError(file) == null)
            .map(file => ({ id: uuidv4(), file, url: URL.createObjectURL(file) }));
        this.setState(prevState => ({
            images: {
                ...prevState.images,
                ...Object.fromEntries(attachedImages.map(image => [image.id, image]))
            }
        }));
        return attachedImages.map(image => createImageCode(image.id, image.file.name)).join('\n');
    }

    deleteImage(imageId) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                text: removeImage(prevState.questionWithChanges.text, imageId),
                untypedAnswer: removeImage(prevState.questionWithChanges.untypedAnswer, imageId)
            }
        }));
    }

    /**
     * Uploads the attached images that are still used in the texts and puts their permanent IDs there.
     * Images are replaced one by one, so if saving fails, the next attempt doesn't upload the same images again.
     * Returns the error text, or null if everything is uploaded.
     */
    async uploadAttachedImages() {
        let image;
        while ((image = this.getNextImageToUpload()) != null) {
            const body = new FormData();
            body.append("file", image.file, image.file.name);
            const response = await CallApi("/Images", "PUT", this.props.accessToken, body);
            if (!response.ok)
                return `Unable to upload "${image.file.name}": ${response.status} ${await GetErrorText(response)}`;

            await this.replaceAttachedImage(image, await response.json());
        }
        return null;
    }

    getNextImageToUpload() {
        const { text, untypedAnswer } = this.state.questionWithChanges;
        // Regardless of the Markdown flags: if the user sets a flag later, the images should be there.
        return [...findImageIds(text), ...findImageIds(untypedAnswer)]
            .map(id => this.state.images[id])
            .find(image => image?.file != null);
    }

    async replaceAttachedImage(attachedImage, uploadedImage) {
        await new Promise(resolve => this.setState(prevState => {
            const { [attachedImage.id]: _, ...otherImages } = prevState.images;
            return {
                images: { ...otherImages, [uploadedImage.id]: uploadedImage },
                questionWithChanges: {
                    ...prevState.questionWithChanges,
                    text: replaceImageId(prevState.questionWithChanges.text, attachedImage.id, uploadedImage.id),
                    untypedAnswer: replaceImageId(prevState.questionWithChanges.untypedAnswer, attachedImage.id, uploadedImage.id)
                }
            };
        }, resolve));
        URL.revokeObjectURL(attachedImage.url);
    }

    forgetImagesToUpload() {
        Object.values(this.state.images).filter(image => image.file != null).forEach(image => URL.revokeObjectURL(image.url));
        this.setState(prevState => ({
            images: Object.fromEntries(Object.entries(prevState.images).filter(([, image]) => image.file == null))
        }));
    }

    addTypedAnswer() {
        this.props.saveScrollPosition();
        const newTypedAnswerText = prompt("Type the answer text", "");
        if (newTypedAnswerText != null && newTypedAnswerText != "") {
            this.setState(prevState => ({
                questionWithChanges: {
                    ...prevState.questionWithChanges,
                    typedAnswers: [
                        ...prevState.questionWithChanges.typedAnswers,
                        {
                            id: uuidv4(),
                            text: newTypedAnswerText
                        }
                    ]
                }
            }));
        }
        this.props.restoreScrollPosition();
    }

    deleteTypedAnswer(id) {
        this.props.saveScrollPosition();
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                typedAnswers: prevState.questionWithChanges.typedAnswers.filter(ans => ans.id != id)
            }
        }))
        this.props.restoreScrollPosition();
    }

    addLabel(labelName) {
        const trimmedLabelName = labelName.trim();
        if (trimmedLabelName !== '' && !this.state.questionWithChanges.labels?.includes(trimmedLabelName)) {
            this.setState(prevState => ({
                questionWithChanges: {
                    ...prevState.questionWithChanges,
                    labels: [
                        ...(prevState.questionWithChanges.labels ?? []),
                        trimmedLabelName
                    ]
                }
            }));
        }
    }

    deleteLabel(labelName) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                labels: prevState.questionWithChanges.labels.filter(label => label != labelName)
            }
        }));
    }

    handleEnabledCheckboxChange(event) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                enabled: event.target.checked
            }
        }));
    }

    handleEttChange(event) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                estimatedTrainingTimeSeconds: event.target.value
            }
        }));
    }

    handleReferenceChange(event) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                reference: event.target.value
            }
        }));
    }

    handleQuestionTypeChange(event) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                type: event.target.value
            }
        }))
    }

    handleQuestionTextChange(text) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                text
            }
        }))
    }

    handleQuestionTextIsMarkdownChange(event) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                textIsMarkdown: event.target.checked
            }
        }))
    }

    handleQuestionUntypedAnswerChange(untypedAnswer) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                untypedAnswer
            }
        }))
    }

    handleQuestionUntypedAnswerIsMarkdownChange(event) {
        this.setState(prevState => ({
            questionWithChanges: {
                ...prevState.questionWithChanges,
                untypedAnswerIsMarkdown: event.target.checked
            }
        }))
    }

    handleLabelChoosing(labelName) {
        if (!this.state.selectedLabelsForQuestionnaire.includes(labelName)) {
            this.setState(prevState => ({
                selectedLabelsForQuestionnaire: [...prevState.selectedLabelsForQuestionnaire, labelName],
                questions: this.getFilteredQuestionsWithAddingLabel(prevState, labelName)
            }))
        } else {
            this.setState(prevState => ({
                selectedLabelsForQuestionnaire: prevState.selectedLabelsForQuestionnaire.filter(v => v !== labelName),
                questions: this.getFilteredQuestionsWithRemovingLabel(prevState, labelName)
            }))
        }
    }

    getFilteredQuestionsWithAddingLabel(prevState, newLabelName) {
        let result;
        if (prevState.selectedLabelsForQuestionnaire.length === 0) {
            result = prevState.questionsBeforeFiltering.filter(qbf => qbf.labels.includes(newLabelName));
        } else {
            result = prevState.questionsBeforeFiltering.filter(qbf => prevState.selectedLabelsForQuestionnaire.every(lbl => qbf.labels.includes(lbl)) && qbf.labels.includes(newLabelName));
        }
        return result;
    }

    getFilteredQuestionsWithRemovingLabel(prevState, removingLabelName) {
        let result;
        if (prevState.selectedLabelsForQuestionnaire.length === 1) {
            result = prevState.questionsBeforeFiltering;
        } else {
            result = prevState.questionsBeforeFiltering.filter(qbf => prevState.selectedLabelsForQuestionnaire.filter(flbl => flbl !== removingLabelName).every(lbl => qbf.labels.includes(lbl)));
        }
        return result;
    }


    startEditingQuestion(item) {
        this.props.saveScrollPosition();
        this.props.setEditorMode(true);
        this.setState({
            questionWithChanges: {
                id: item.id,
                type: item.type,
                text: item.text ?? '',
                textIsMarkdown: item.textIsMarkdown ?? false,
                untypedAnswer: item.untypedAnswer ?? '',
                untypedAnswerIsMarkdown: item.untypedAnswerIsMarkdown ?? false,
                typedAnswers: item.typedAnswers,
                estimatedTrainingTimeSeconds: item.estimatedTrainingTimeSeconds,
                enabled: item.enabled,
                reference: item.reference ?? '',
                labels: item.labels
            },
            editingQuestionId: item.id,
            editingQuestionError: false,
            editingQuestionErrorText: ''
        });
    }

    async startAddingQuestion() {
        if (!this.props.isInEditorMode) {
            const newQuestionDraft = {
                id: uuidv4(),
                type: this.state.addingQuestionLastType,
                text: '',
                textIsMarkdown: this.state.addingQuestionLastTextIsMarkdown,
                untypedAnswer: '',
                untypedAnswerIsMarkdown: this.state.addingQuestionLastUntypedAnswerIsMarkdown,
                typedAnswers: [],
                estimatedTrainingTimeSeconds: this.state.addingQuestionLastEstimatedTrainingTimeSeconds,
                enabled: true,
                reference: '',
                labels: []
            }
            this.props.setEditorMode(true);
            this.setState(prevState => ({
                addingQuestionEnabled: true,
                questions: [
                    newQuestionDraft,
                    ...prevState.questions
                ],
                questionWithChanges: newQuestionDraft,
                editingQuestionId: newQuestionDraft.id,
                editingQuestionError: false,
                editingQuestionErrorText: ''
            }))
        }
    }

    async deleteQuestion(id) {
        if (this.state.editingQuestionIsSaving)
            return;
        if (!this.state.addingQuestionEnabled) {
            const confirmed = window.confirm("Do you really want to delete the question?");
            if (confirmed) {
                try {
                    this.props.saveScrollPosition();
                    const body = {
                        questionnaireId: this.props.currentItem.id,
                        deletedQuestions: [
                            {
                                id
                            }
                        ]
                    }

                    const response = await CallApi("/Repository/Questions", "POST", this.props.accessToken, JSON.stringify(body));
                    if (response.ok) {
                        this.props.setEditorMode(false);
                        this.setState({
                            editingQuestionId: null,
                            editingQuestionError: false,
                            editingQuestionErrorText: '',
                            addingQuestionEnabled: false
                        });
                        this.forgetImagesToUpload();
                        await this.refresh();
                    }
                    else {
                        const errorText = await GetErrorText(response);

                        this.setState({
                            editingQuestionError: true,
                            editingQuestionErrorText: `${response.status} ${errorText}`
                        });
                    }
                }
                catch (error) {
                    console.log(error);
                    this.setState({
                        editingQuestionError: true,
                        editingQuestionErrorText: "Error: Unable to save changes."
                    });
                }
            }
        }
        else {
            this.cancelQuestionToEdit();
        }
    }
}

export default QuestionnairesDetails;