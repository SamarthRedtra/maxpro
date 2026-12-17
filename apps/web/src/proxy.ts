// Next.js 16 uses proxy.ts (not the old middleware.ts naming).
import createMiddleware from 'next-intl/middleware';
import {NextResponse, type NextRequest} from 'next/server';
import {routing} from './i18n/routing';

const intl = createMiddleware(routing);
const frappeMode = process.env.NEXT_PUBLIC_MAXPRO_DATA_MODE === 'frappe';

export default function proxy(request: NextRequest) {
  if (frappeMode) {
    // UX guard only: Frappe re-authorizes every request. Frappe sets sid=Guest after logout.
    const match = request.nextUrl.pathname.match(/^\/(en|ar)\/(?:workspace|account)(\/|$)/);
    const sid = request.cookies.get('sid')?.value;
    if (match && (!sid || sid === 'Guest')) {
      const url = request.nextUrl.clone();
      url.pathname = `/${match[1]}/sign-in`;
      url.search = `?next=${encodeURIComponent(request.nextUrl.pathname + request.nextUrl.search)}`;
      return NextResponse.redirect(url);
    }
  }
  return intl(request);
}

export const config = {
  matcher: '/((?!api|frappe|files|trpc|_next|_vercel|.*\\..*).*)'
};
