/** Server-side Frappe access for public pages (no user session; guest-safe endpoints only). */
import {cache} from 'react';
import type {PublicProperty} from '@/lib/frappe-repository';
import type {PublicProject, PublicProjectPage} from '@/lib/projects';

const base = () => (process.env.FRAPPE_URL ?? 'http://127.0.0.1:8009').replace(/\/$/, '');

async function ask<T>(method: string, params: Record<string, string> = {}, fresh = false): Promise<{status: number; message: T | null} | null> {
  const query = new URLSearchParams(params);
  try {
    const res = await fetch(`${base()}/api/method/${method}${[...query].length ? `?${query}` : ''}`, {headers: {Accept: 'application/json'}, ...fresh ? {cache: 'no-store' as const} : {next: {revalidate: 60}}, signal: AbortSignal.timeout(8000)});
    return {status: res.status, message: res.ok ? ((await res.json()) as {message?: T}).message ?? null : null};
  } catch {
    return null;
  }
}

export const publicGet = async <T>(method: string, params?: Record<string, string>): Promise<T | null> => (await ask<T>(method, params))?.message ?? null;

/** One published home. `missing` only when the server says so; null when it did not answer, so a busy minute never turns a listing into "not found". */
export async function publicHome(id: string): Promise<PublicProperty | 'missing' | null> {
  const answer = await ask<PublicProperty>('aqarpro.api.public.get_property', {name: id});
  return answer?.status === 404 ? 'missing' : answer?.message ?? null;
}

/** The most homes the server sends in one answer (`list_properties` in aqarpro/api/public.py). */
const HOME_LIMIT = 100;

/** The published homes, or null when the server cannot be reached. `more`: there may be others. */
export async function publicHomes(): Promise<{homes: PublicProperty[]; more: boolean} | null> {
  const homes = await publicGet<PublicProperty[]>('aqarpro.api.public.list_properties', {limit: String(HOME_LIMIT)});
  return homes && {homes, more: homes.length >= HOME_LIMIT};
}

/** Published developer projects, or null when the server cannot be reached. */
export const publicProjects = () => publicGet<PublicProject[]>('aqarpro.api.project.public_projects');
/** Always read fresh, so a unit that was just sold is never offered; once per request. */
export const publicProject = cache(async (name: string): Promise<PublicProjectPage | 'missing' | null> => {
  const answer = await ask<PublicProjectPage>('aqarpro.api.project.public_project', {name}, true);
  return answer?.status === 404 ? 'missing' : answer?.message ?? null;
});

export const frappeServerUrl = base;
