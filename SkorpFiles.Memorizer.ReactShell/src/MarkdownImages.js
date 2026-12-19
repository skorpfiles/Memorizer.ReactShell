// Uploaded images are written in Markdown texts as ![alt](img:{imageId}). The API finds the references in the same way
// (see MarkdownImages.cs there): any img:{imageId} counts, but only in the fields that are Markdown.

export const SupportedImageTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
export const MaxImageSizeMegabytes = 5;
export const MaxImagesCountInLinksRequest = 100;

const guidPattern = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

function createReferenceRegex(idPattern) {
    // The preceding character is captured rather than looked behind: older Safari versions don't support lookbehind.
    return new RegExp(`(^|[^a-z0-9])img:(${idPattern})(?![0-9a-f-])`, "gi");
}

/** The image ID if the URL is exactly img:{imageId}, otherwise null. */
export function getImageIdFromUrl(url) {
    const match = new RegExp(`^img:(${guidPattern})$`, "i").exec(url ?? '');
    return match != null ? match[1].toLowerCase() : null;
}

/** The distinct IDs of the images referenced in the text, in the order of their first appearance. */
export function findImageIds(text) {
    return [...new Set(Array.from((text ?? '').matchAll(createReferenceRegex(guidPattern)), match => match[2].toLowerCase()))];
}

/** The distinct IDs of the images of a question: the ones referenced in its fields that are Markdown. */
export function findQuestionImageIds(question) {
    return [...new Set([
        ...(question.textIsMarkdown ? findImageIds(question.text) : []),
        ...(question.untypedAnswerIsMarkdown ? findImageIds(question.untypedAnswer) : [])
    ])];
}

/** The Markdown code of an image, with the file name (without the extension) as the alternative text. */
export function createImageCode(imageId, fileName) {
    const alternativeText = (fileName ?? '')
        .replace(/\.[^.]*$/, '')
        .replace(/[[\]\\`<>\r\n]/g, ' ')
        .trim();
    return `![${alternativeText}](img:${imageId})`;
}

export function replaceImageId(text, oldImageId, newImageId) {
    return text.replace(createReferenceRegex(oldImageId), (match, precedingCharacter) => `${precedingCharacter}img:${newImageId}`);
}

/** Removes the codes of the image from the text, and then its references in any other form (a link, a definition). */
export function removeImage(text, imageId) {
    return text
        .replace(new RegExp(`!\\[[^\\]]*\\]\\(\\s*<?img:${imageId}(?![0-9a-f-])[^)]*\\)`, "gi"), '')
        .replace(createReferenceRegex(imageId), '$1');
}

/** Links to uploaded images are temporary. Files that are attached but not uploaded yet have no expiration time. */
export function isImageLinkExpired(image) {
    return image.expirationTime != null && new Date(image.expirationTime) <= new Date();
}

/** The reason why the file cannot be uploaded as an image, or null if it can. */
export function getImageFileError(file) {
    if (!SupportedImageTypes.includes(file.type))
        return `"${file.name}" is not a supported image: only JPEG, PNG, GIF and WebP are accepted.`;
    if (file.size > MaxImageSizeMegabytes * 1024 * 1024)
        return `"${file.name}" is larger than ${MaxImageSizeMegabytes} MB.`;
    return null;
}
