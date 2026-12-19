import { createImageCode, findImageIds, findQuestionImageIds, getImageFileError, getImageIdFromUrl, removeImage, replaceImageId } from './MarkdownImages';

const id1 = "11111111-1111-4111-8111-11111111111a";
const id2 = "22222222-2222-4222-8222-22222222222b";

test('finds distinct image IDs in the order of their appearance', () => {
    expect(findImageIds(`![a](img:${id2}) text ![b](img:${id1} "title") ![c](IMG:${id2.toUpperCase()})`)).toEqual([id2, id1]);
    expect(findImageIds(`img:${id1} img:${id2}`)).toEqual([id1, id2]);
});

test('finds only complete image references', () => {
    expect(findImageIds(null)).toEqual([]);
    expect(findImageIds('![a](https://example.com/a.png) img:1234')).toEqual([]);
    expect(findImageIds(`someimg:${id1} img:${id1}0 img:${id1}-1`)).toEqual([]);
});

test('finds images of a question only in its Markdown fields', () => {
    const question = { text: `![](img:${id1})`, untypedAnswer: `![](img:${id2})` };
    expect(findQuestionImageIds(question)).toEqual([]);
    expect(findQuestionImageIds({ ...question, textIsMarkdown: true })).toEqual([id1]);
    expect(findQuestionImageIds({ ...question, textIsMarkdown: true, untypedAnswerIsMarkdown: true })).toEqual([id1, id2]);
});

test('gets an image ID only from an image URL', () => {
    expect(getImageIdFromUrl(`img:${id1}`)).toBe(id1);
    expect(getImageIdFromUrl(`https://example.com/img:${id1}`)).toBeNull();
    expect(getImageIdFromUrl(undefined)).toBeNull();
});

test('creates an image code with a safe alternative text', () => {
    expect(createImageCode(id1, 'my.photo.png')).toBe(`![my.photo](img:${id1})`);
    expect(createImageCode(id1, 'a]b[`c.png')).toBe(`![a b  c](img:${id1})`);
});

test('replaces an image ID', () => {
    expect(replaceImageId(`![a](img:${id1}) ![b](img:${id2}) ![c](img:${id1})`, id1, id2))
        .toBe(`![a](img:${id2}) ![b](img:${id2}) ![c](img:${id2})`);
});

test('removes all the references to an image and nothing else', () => {
    expect(removeImage(`A ![a](img:${id1})B ![b](img:${id2})![c](img:${id1} "title")`, id1)).toBe(`A B ![b](img:${id2})`);
    expect(findImageIds(removeImage(`![a][x]\n\n[x]: img:${id1}`, id1))).toEqual([]);
});

test('checks image files', () => {
    expect(getImageFileError({ name: 'a.png', type: 'image/png', size: 5 * 1024 * 1024 })).toBeNull();
    expect(getImageFileError({ name: 'a.png', type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toMatch(/larger than 5 MB/);
    expect(getImageFileError({ name: 'a.svg', type: 'image/svg+xml', size: 1 })).toMatch(/not a supported image/);
});
