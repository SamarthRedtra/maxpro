/** Same-origin Frappe RPC client. Requests go to /frappe/* which Next rewrites to the Frappe site,
 * so the HTTP-only `sid` cookie is first-party. Mutations carry X-Frappe-CSRF-Token and an
 * optional Idempotency-Key. Errors are mapped to stable codes from Frappe's `exc_type`. */
import type {ApiErrorCode} from '../api-contracts';

export const FRAPPE_BASE = '/frappe';
let csrfToken: string | null = null;
export const setCsrfToken = (token: string | null) => {csrfToken = token;};

export class FrappeError extends Error {
  constructor(public code: ApiErrorCode, message: string, public status: number, public retryAfterSeconds?: number) {
    super(message);
  }
}

const EXC_CODES: Record<string, ApiErrorCode> = {
  AqarForbiddenError: 'forbidden',
  PermissionError: 'forbidden',
  AqarConflictError: 'conflict',
  TimestampMismatchError: 'conflict',
  AqarCapacityError: 'capacity',
  AqarValidationError: 'validation',
  ValidationError: 'validation',
  MandatoryError: 'validation',
  LinkValidationError: 'validation',
  DuplicateEntryError: 'conflict',
  DoesNotExistError: 'not-found',
  AuthenticationError: 'unauthenticated',
  SessionExpired: 'unauthenticated',
  CSRFTokenError: 'unauthenticated',
  RateLimitExceededError: 'rate-limited',
  TooManyRequestsError: 'rate-limited',
  AqarUnavailableError: 'unavailable',
};

const stripHtml = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

function errorMessage(body: Record<string, unknown> | null, fallback: string): string {
  try {
    if (body?._server_messages) {
      const messages = JSON.parse(String(body._server_messages)) as string[];
      const last = messages.map(m => {try {return (JSON.parse(m) as {message?: string}).message ?? m;} catch {return m;}}).filter(Boolean).at(-1);
      if (last) return stripHtml(last);
    }
    if (typeof body?.exception === 'string') return stripHtml(body.exception.replace(/^[\w.]+:\s*/, ''));
    if (typeof body?.message === 'string') return stripHtml(body.message);
  } catch {/* fall through */}
  return fallback;
}

function codeFor(status: number, excType: string | undefined): ApiErrorCode {
  if (excType && EXC_CODES[excType]) return EXC_CODES[excType];
  if (status === 401) return 'unauthenticated';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not-found';
  if (status === 409) return 'conflict';
  if (status === 402) return 'capacity';
  if (status === 417 || status === 422) return 'validation';
  if (status === 429) return 'rate-limited';
  return 'unavailable';
}

type RpcOptions = {method?: 'GET' | 'POST'; idempotencyKey?: string; signal?: AbortSignal};

export async function rpc<T>(method: string, args: Record<string, unknown> = {}, options: RpcOptions = {}, retried = false): Promise<T> {
  const httpMethod = options.method ?? 'POST';
  const headers: Record<string, string> = {Accept: 'application/json'};
  let url = `${FRAPPE_BASE}/api/method/${method}`;
  let body: string | undefined;
  if (httpMethod === 'GET') {
    const query = new URLSearchParams(Object.entries(args).filter(([, v]) => v !== undefined && v !== null).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)]));
    if ([...query].length) url += `?${query}`;
  } else {
    headers['Content-Type'] = 'application/json';
    if (csrfToken) headers['X-Frappe-CSRF-Token'] = csrfToken;
    if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
    body = JSON.stringify(args);
  }
  let res: Response;
  try {
    res = await fetch(url, {method: httpMethod, headers, body, credentials: 'same-origin', signal: options.signal});
  } catch {
    throw new FrappeError('unavailable', 'The AqarPro server could not be reached. Your draft is kept; retry when the connection is back.', 0);
  }
  let json: Record<string, unknown> | null = null;
  try {json = await res.json();} catch {json = null;}
  if (res.ok && json && !json.exc_type && !json.exc) return json.message as T;
  const excType = typeof json?.exc_type === 'string' ? json.exc_type : undefined;
  if (excType === 'CSRFTokenError' && !retried) {
    await refreshCsrf();
    return rpc<T>(method, args, options, true);
  }
  // A read can be repeated safely, and a busy database clears within moments.
  if (httpMethod === 'GET' && res.status >= 500 && !retried) return rpc<T>(method, args, options, true);
  const message = errorMessage(json, res.status >= 500 ? 'Something went wrong on our side. Please try again.' : `Request failed (${res.status}).`);
  // What Frappe says to a visitor whose session ended, for any method that needs one.
  const signedOut = res.status === 403 && /Login to access/.test(message);
  const retryAfter = Number(res.headers.get('Retry-After')) || undefined;
  throw new FrappeError(signedOut ? 'unauthenticated' : codeFor(res.status, excType), signedOut ? 'Sign in to continue.' : message, res.status, retryAfter);
}

export async function refreshCsrf(): Promise<void> {
  const session = await rpc<{csrfToken: string | null}>('aqarpro.api.session.get_session', {}, {method: 'GET'});
  setCsrfToken(session.csrfToken);
}

/** Upload a file to Frappe and attach it to a document (used for property media). */
export async function uploadFile(file: File, doctype: string, docname: string, isPrivate = false): Promise<{file_url: string; name: string}> {
  const form = new FormData();
  form.append('file', file, file.name);
  form.append('doctype', doctype);
  form.append('docname', docname);
  form.append('is_private', isPrivate ? '1' : '0');
  const headers: Record<string, string> = {Accept: 'application/json'};
  if (csrfToken) headers['X-Frappe-CSRF-Token'] = csrfToken;
  const res = await fetch(`${FRAPPE_BASE}/api/method/upload_file`, {method: 'POST', body: form, headers, credentials: 'same-origin'});
  let json: Record<string, unknown> | null = null;
  try {json = await res.json();} catch {json = null;}
  if (!res.ok || !json?.message) {
    const excType = typeof json?.exc_type === 'string' ? json.exc_type : undefined;
    throw new FrappeError(codeFor(res.status, excType), errorMessage(json, 'Upload failed.'), res.status);
  }
  return json.message as {file_url: string; name: string};
}

/** POST a file to a whitelisted method as multipart form data (the method reads frappe.request.files["file"]). */
export async function uploadToMethod<T>(method: string, file: File, fields: Record<string, string>): Promise<T> {
  const form = new FormData();
  form.append('file', file, file.name);
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  const headers: Record<string, string> = {Accept: 'application/json', 'Idempotency-Key': newIdempotencyKey()};
  if (csrfToken) headers['X-Frappe-CSRF-Token'] = csrfToken;
  let res: Response;
  try {res = await fetch(`${FRAPPE_BASE}/api/method/${method}`, {method: 'POST', body: form, headers, credentials: 'same-origin'});}
  catch {throw new FrappeError('unavailable', 'The AqarPro server could not be reached. Retry when the connection is back.', 0);}
  let json: Record<string, unknown> | null = null;
  try {json = await res.json();} catch {json = null;}
  if (res.ok && json && !json.exc_type && !json.exc) return json.message as T;
  const excType = typeof json?.exc_type === 'string' ? json.exc_type : undefined;
  throw new FrappeError(codeFor(res.status, excType), errorMessage(json, 'Upload failed.'), res.status);
}

/** Frappe returns site-relative file URLs; route them through the same-origin proxy. */
export const fileUrl = (url: string | null | undefined) => !url ? '' : url.startsWith('/files/') || url.startsWith('/private/') ? `${FRAPPE_BASE}${url}` : url;

/** The same for photos whose URL carries the backend's own host, which a browser often cannot reach (e.g. `aqarpro.local`). */
export function mediaSrc(url?: string | null): string {
  if (!url) return '';
  let path = url;
  if (url.startsWith('http')) {try {path = new URL(url).pathname;} catch {return '';}}
  if (path.startsWith('/files/')) return path;
  if (path.startsWith('/private/files/')) return `${FRAPPE_BASE}${path}`;
  return url.startsWith('http') ? url : `${FRAPPE_BASE}${url}`;
}

export const newIdempotencyKey = () => crypto.randomUUID();
