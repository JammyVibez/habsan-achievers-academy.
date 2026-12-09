/**
 * Reads a fetch reply without ever throwing.
 *
 * A crashed route, a truncated stream or an empty body makes `response.json()`
 * throw "Unexpected end of JSON input" and hides the real problem. This helper
 * turns every reply into a plain result with a readable message.
 */

export type ApiJson = Record<string, any>;

export type JsonReply<T = ApiJson> = {
  ok: boolean;
  status: number;
  data: T;
  /** Message from the server when the reply is not ok, otherwise null. */
  error: string | null;
};

export async function readJson<T = ApiJson>(response: Response): Promise<JsonReply<T>> {
  const text = await response.text().catch(() => '');
  let parsed: unknown = null;

  if (text.trim().length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  const body = parsed !== null && typeof parsed === 'object' ? (parsed as T & ApiJson) : ({} as T & ApiJson);
  const serverMessage =
    typeof (body as ApiJson).error === 'string' && (body as ApiJson).error.trim().length > 0
      ? ((body as ApiJson).error as string)
      : null;

  let failure: string | null = null;
  if (!response.ok) {
    if (serverMessage) {
      failure = serverMessage;
    } else if (text.trim().length === 0) {
      failure = `The server stopped before it answered (HTTP ${response.status}). Please try again in a moment.`;
    } else if (parsed === null) {
      failure = `The server sent a reply this page could not read (HTTP ${response.status}). Please reload the page.`;
    } else {
      failure = `The request failed (HTTP ${response.status}). Please try again.`;
    }
  } else if (parsed === null) {
    failure = 'The server sent an empty reply. Please reload the page and try again.';
  } else if (serverMessage) {
    failure = serverMessage;
  }

  return {
    ok: response.ok && failure === null,
    status: response.status,
    data: body as T,
    error: response.ok && failure === null ? null : failure,
  };
}
