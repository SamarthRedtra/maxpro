/** Server-side Frappe access for public pages (no user session; guest-safe endpoints only). */
const base = () => (process.env.FRAPPE_URL ?? 'http://127.0.0.1:8009').replace(/\/$/, '');

export async function publicGet<T>(method: string, params: Record<string, string> = {}): Promise<T | null> {
  const query = new URLSearchParams(params);
  try {
    const res = await fetch(`${base()}/api/method/${method}${[...query].length ? `?${query}` : ''}`, {headers: {Accept: 'application/json'}, next: {revalidate: 60}});
    if (!res.ok) return null;
    const json = (await res.json()) as {message?: T};
    return json.message ?? null;
  } catch {
    return null;
  }
}

export const frappeServerUrl = base;
