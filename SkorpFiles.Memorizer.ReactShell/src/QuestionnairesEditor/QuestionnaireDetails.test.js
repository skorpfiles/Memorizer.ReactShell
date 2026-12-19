import { createEvent, fireEvent, render, screen, waitFor } from '@testing-library/react';
import QuestionnaireDetails from './QuestionnaireDetails';
import { CallApi } from '../GlobalUtilities';

jest.mock('../GlobalUtilities', () => ({
    ...jest.requireActual('../GlobalUtilities'),
    CallApi: jest.fn()
}));

// react-markdown consists of ES modules, which Jest in react-scripts doesn't support.
jest.mock('../MarkdownText.jsx', () => function MarkdownText({ text }) {
    return <div data-testid="markdown">{text}</div>;
});

const questionId = "33333333-3333-4333-8333-333333333333";
const savedImageId = "11111111-1111-4111-8111-111111111111";
const uploadedImageId = "22222222-2222-4222-8222-222222222222";
const expirationTime = new Date(Date.now() + 3600000).toISOString();

let question;
let uploadResponses;

function createResponse(body, status = 200) {
    return {
        ok: status < 400,
        status,
        headers: { get: () => typeof body === "string" ? "text/plain" : "application/json" },
        json: async () => body,
        text: async () => typeof body === "string" ? body : JSON.stringify(body)
    };
}

function getCalls(path, method) {
    return CallApi.mock.calls.filter(call => call[0].startsWith(path) && call[1] === method);
}

function getSavedQuestion(list = "updatedQuestions") {
    const calls = getCalls("/Repository/Questions", "POST");
    return JSON.parse(calls[calls.length - 1][3])[list][0];
}

async function renderDetails() {
    render(
        <QuestionnaireDetails
            currentItem={{ id: "44444444-4444-4444-8444-444444444444", name: "Questionnaire", ownerId: "user" }}
            userId="user"
            accessToken="token"
            isInEditorMode={false}
            setEditorMode={() => { }}
            saveScrollPosition={() => { }}
            restoreScrollPosition={() => { }}
        />
    );
    await screen.findByText(/Question text/);
}

async function startEditing() {
    await renderDetails();
    fireEvent.mouseEnter(screen.getByText(/Question text/).closest('[style*="display: table;"]'));
    fireEvent.click(screen.getByAltText("edit"));
}

function pasteImage(textarea, file, types = ["Files"]) {
    const event = createEvent.paste(textarea, { clipboardData: { types, files: [file] } });
    fireEvent(textarea, event);
    return event;
}

function createImageFile(name = "image.png", type = "image/png") {
    return new File(["content"], name, { type });
}

beforeAll(() => {
    // Used by react-textarea-autosize, but absent in jsdom.
    document.fonts = { addEventListener: () => { }, removeEventListener: () => { } };
});

beforeEach(() => {
    question = {
        id: questionId, type: "untypedAnswer", text: "Question text", untypedAnswer: "Answer", typedAnswers: [],
        estimatedTrainingTimeSeconds: 5, enabled: true, reference: null, labels: [], textIsMarkdown: false, untypedAnswerIsMarkdown: false
    };
    uploadResponses = [createResponse({ id: uploadedImageId, url: "https://storage/uploaded", expirationTime })];
    URL.createObjectURL = jest.fn(() => "blob:image");
    URL.revokeObjectURL = jest.fn();
    CallApi.mockReset();
    CallApi.mockImplementation(async (path, method, accessToken, body) => {
        if (path.startsWith("/Repository/Questions?"))
            return createResponse({ questions: [question] });
        if (path.startsWith("/Repository/Questionnaire/"))
            return createResponse({ labelsForQuestionnaire: [] });
        if (path === "/Images/Links")
            return createResponse({ images: JSON.parse(body).imageIds.map(id => ({ id, url: `https://storage/${id}`, expirationTime })) });
        if (path === "/Images")
            return uploadResponses.shift();
        return createResponse({});
    });
});

test('shows the preview and enables attaching images only when Markdown is checked', async () => {
    await startEditing();
    expect(screen.queryByTestId("markdown")).not.toBeInTheDocument();
    screen.getAllByTitle("Attach an image").forEach(button => expect(button).toBeDisabled());

    fireEvent.click(screen.getAllByLabelText("Markdown")[0]);

    expect(screen.getByTestId("markdown")).toHaveTextContent("Question text");
    expect(screen.getAllByTitle("Attach an image")[0]).toBeEnabled();
    expect(screen.getAllByTitle("Attach an image")[1]).toBeDisabled();

    fireEvent.click(screen.getByAltText("save"));
    await waitFor(() => expect(getCalls("/Repository/Questions", "POST")).toHaveLength(1));
    expect(getSavedQuestion()).toMatchObject({ textIsMarkdown: true, untypedAnswerIsMarkdown: false });
    await screen.findByText(/Question text/);
});

test('uses the Markdown flags of the last saved question for the next new one', async () => {
    await startEditing();
    fireEvent.click(screen.getAllByLabelText("Markdown")[1]);
    fireEvent.click(screen.getByAltText("save"));
    await waitFor(() => expect(screen.queryByAltText("save")).not.toBeInTheDocument());

    fireEvent.click(screen.getByText("Add a question"));
    expect(screen.getByPlaceholderText("Type the question.")).toHaveValue("");
    expect(screen.getAllByLabelText("Markdown")[0]).not.toBeChecked();
    expect(screen.getAllByLabelText("Markdown")[1]).toBeChecked();

    // Changes that are not saved are not remembered, like the type and the estimated training time.
    fireEvent.click(screen.getAllByLabelText("Markdown")[0]);
    fireEvent.click(screen.getByAltText("close"));
    fireEvent.click(screen.getByText("Add a question"));
    expect(screen.getAllByLabelText("Markdown")[0]).not.toBeChecked();
    expect(screen.getAllByLabelText("Markdown")[1]).toBeChecked();
});

test('inserts a pasted image at the cursor and uploads it before saving the question', async () => {
    question.textIsMarkdown = true;
    await startEditing();
    const textarea = screen.getByPlaceholderText("Type the question.");
    textarea.focus();
    textarea.setSelectionRange(9, 9);
    pasteImage(textarea, createImageFile());

    expect(textarea.value).toMatch(/^Question !\[image\]\(img:[0-9a-f-]{36}\)text$/);
    expect(textarea.selectionStart).toBe(textarea.value.length - "text".length);
    expect(screen.getByTitle("Delete the image")).toBeInTheDocument();
    expect(getCalls("/Images", "PUT")).toHaveLength(0);

    fireEvent.click(screen.getByAltText("save"));
    await waitFor(() => expect(getCalls("/Repository/Questions", "POST")).toHaveLength(1));
    expect(getCalls("/Images", "PUT")[0][3].get("file").name).toBe("image.png");
    expect(getSavedQuestion().text).toBe(`Question ![image](img:${uploadedImageId})text`);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:image");
    await screen.findByText(/Question text/);
});

test('inserts a chosen image at the end when the cursor is out of the text field', async () => {
    question.untypedAnswerIsMarkdown = true;
    await startEditing();
    fireEvent.click(screen.getAllByTitle("Attach an image")[1]);
    fireEvent.change(document.querySelectorAll('input[type="file"]')[1], { target: { files: [createImageFile("scheme.png")] } });
    expect(screen.getByPlaceholderText("Type the untyped answer.").value).toMatch(/^Answer!\[scheme\]\(img:[0-9a-f-]{36}\)$/);
});

test('keeps the cursor position when Markdown is checked before choosing an image', async () => {
    await startEditing();
    const textarea = screen.getByPlaceholderText("Type the question.");
    textarea.focus();
    textarea.setSelectionRange(0, 0);
    screen.getAllByLabelText("Markdown")[0].focus();
    fireEvent.click(screen.getAllByLabelText("Markdown")[0]);
    fireEvent.click(screen.getAllByTitle("Attach an image")[0]);
    fireEvent.change(document.querySelectorAll('input[type="file"]')[0], { target: { files: [createImageFile()] } });
    expect(textarea.value).toMatch(/^!\[image\]\(img:[0-9a-f-]{36}\)Question text$/);
    expect(textarea).toHaveFocus();
});

test('does not take over pasting of formatted text or pasting to a plain text', async () => {
    question.textIsMarkdown = true;
    await startEditing();
    const textPaste = pasteImage(screen.getByPlaceholderText("Type the question."), createImageFile(), ["text/plain", "text/html", "Files"]);
    expect(textPaste.defaultPrevented).toBe(false);
    const plainFieldPaste = pasteImage(screen.getByPlaceholderText("Type the untyped answer."), createImageFile());
    expect(plainFieldPaste.defaultPrevented).toBe(false);
    expect(screen.queryByTitle("Delete the image")).not.toBeInTheDocument();
});

test('keeps editing after a failed upload and does not upload the same image again', async () => {
    question.textIsMarkdown = true;
    const secondImageId = "55555555-5555-4555-8555-555555555555";
    uploadResponses.push(createResponse("The image is too big.", 400), createResponse({ id: secondImageId, url: "https://storage/second", expirationTime }));
    await startEditing();
    const textarea = screen.getByPlaceholderText("Type the question.");
    pasteImage(textarea, createImageFile("first.png"));
    pasteImage(textarea, createImageFile("second.png"));

    fireEvent.click(screen.getByAltText("save"));
    expect(await screen.findByRole("alert")).toHaveTextContent('Unable to upload "second.png": 400 The image is too big.');
    expect(getCalls("/Repository/Questions", "POST")).toHaveLength(0);

    fireEvent.click(screen.getByAltText("save"));
    await waitFor(() => expect(getCalls("/Repository/Questions", "POST")).toHaveLength(1));
    expect(getCalls("/Images", "PUT").map(call => call[3].get("file").name)).toEqual(["first.png", "second.png", "second.png"]);
    expect(getSavedQuestion().text).toBe(`Question text![first](img:${uploadedImageId})![second](img:${secondImageId})`);
    await screen.findByText(/Question text/);
});

test('rejects files that are not supported images', async () => {
    question.textIsMarkdown = true;
    await startEditing();
    const textarea = screen.getByPlaceholderText("Type the question.");
    pasteImage(textarea, createImageFile("a.bmp", "image/bmp"));
    expect(screen.getByRole("alert")).toHaveTextContent("not a supported image");
    expect(textarea).toHaveValue("Question text");
});

test('shows the questions without waiting for the image links', async () => {
    question.textIsMarkdown = true;
    question.text = `Question text ![a](img:${savedImageId})`;
    let sendLinks;
    const defaultCallApi = CallApi.getMockImplementation();
    CallApi.mockImplementation((path, ...args) => path === "/Images/Links"
        ? new Promise(resolve => { sendLinks = () => resolve(defaultCallApi(path, ...args)); })
        : defaultCallApi(path, ...args));

    await startEditing();
    expect(screen.getByLabelText("Loading the image")).toBeInTheDocument();

    sendLinks();
    await waitFor(() => expect(document.querySelector(`img[src="https://storage/${savedImageId}"]`)).toBeInTheDocument());
    expect(screen.queryByLabelText("Loading the image")).not.toBeInTheDocument();
    expect(getCalls("/Images/Links", "POST")).toHaveLength(1);
});

test('deletes an image from the texts', async () => {
    question.textIsMarkdown = true;
    question.text = `Question text ![a](img:${savedImageId})`;
    await startEditing();
    expect(getCalls("/Images/Links", "POST").map(call => JSON.parse(call[3]).imageIds)).toEqual([[savedImageId]]);

    fireEvent.click(screen.getByTitle("Delete the image"));
    expect(screen.getByPlaceholderText("Type the question.")).toHaveValue("Question text ");
    expect(screen.getByText("No images")).toBeInTheDocument();

    fireEvent.click(screen.getByAltText("save"));
    await waitFor(() => expect(getCalls("/Repository/Questions", "POST")).toHaveLength(1));
    expect(getSavedQuestion().text).toBe("Question text ");
    expect(getCalls("/Images", "PUT")).toHaveLength(0);
    await screen.findByText(/Question text/);
});
