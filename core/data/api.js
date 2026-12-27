/* Helper, not on class diagram · api(method, path, body): one request to the Flask backend (backend/README.md), JSON in and out */

/** What went wrong: status is the HTTP status, or 0 when the server couldn't be reached. The message is short enough to show */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** The answer's JSON. Throws an ApiError when the server refuses or can't be reached. The session cookie goes along by itself */
export async function api(method, path, body) {
  const options = { method };
  if (method === 'POST' || method === 'PUT') {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body ?? {});
  }
  let response;
  let answer;
  try {
    response = await fetch(`/api/${path}`, options);
    answer = await response.json();
  } catch {
    throw new ApiError('Can’t reach PanPan. Try again', response?.status ?? 0);
  }
  if (!response.ok) throw new ApiError(answer?.error ?? 'Something went wrong. Try again', response.status);
  return answer;
}
