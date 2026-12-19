import { ApiHostUrl } from './GlobalConstants';

export async function CallApi(relativePath, method, accessToken, body) {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Access-Control-Allow-Origin,Access-Control-Allow-Headers,content-type, Authorization',
    }

    // For a form with files, the browser sets the content type itself, because it contains the boundary of the form parts.
    if (!(body instanceof FormData)) {
        headers['content-type'] = 'application/json;charset=UTF-8';
    }

    if (accessToken != null) {
        headers['Authorization'] = `Bearer ${accessToken}`;
    }

    const init = {
        method: method,
        headers: headers
    };

    if (body != null) {
        init['body'] = body;
    }

    return await fetch(ApiHostUrl + relativePath, init);
}

/** The error message of an unsuccessful response: the API returns either an object with the error text or just a text. */
export async function GetErrorText(response) {
    const body = await response.text();
    try {
        const result = JSON.parse(body);
        return (typeof result === "string" ? result : result.errorText ?? result.title) ?? '';
    }
    catch {
        return response.headers.get("content-type")?.startsWith("text/plain") ? body : '';
    }
}