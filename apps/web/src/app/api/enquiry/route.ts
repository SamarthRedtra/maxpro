/** Website enquiry relay: validates input, then signs it with the shared webhook secret so the browser
 * never holds the secret. Frappe (aqarpro.api.webhooks.direct_inquiry) verifies signature + replay window,
 * deduplicates and routes the lead. */
import {createHmac, randomUUID} from 'node:crypto';
import {NextResponse} from 'next/server';
import {frappeServerUrl} from '@/lib/server/frappe';

export async function POST(request: Request) {
  const secret = process.env.AQARPRO_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({error: 'Enquiries are not configured.'}, {status: 503});
  let input: Record<string, unknown>;
  try {input = await request.json();} catch {return NextResponse.json({error: 'Invalid request.'}, {status: 400});}
  const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const property = text(input.property, 100);
  const project = text(input.project, 100);
  const name = text(input.name, 140);
  const email = text(input.email, 140);
  const phone = text(input.phone, 30);
  const message = text(input.message, 2000);
  if ((!property && !project) || !name || (!email && !phone)) return NextResponse.json({error: 'Name, property and an email or phone are required.'}, {status: 422});
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({error: 'Enter a valid email.'}, {status: 422});
  if (phone && !/^\+?[0-9 ()-]{6,20}$/.test(phone)) return NextResponse.json({error: 'Enter a valid phone number.'}, {status: 422});
  const body = JSON.stringify({property: property || undefined, project: project || undefined, name, email: email || undefined, phone: phone || undefined, message, reply_opt_in: input.consent === true, marketing: input.marketing === true, source_page: text(input.page, 140), inquiry_id: `WEB-${randomUUID()}`});
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');
  const res = await fetch(`${frappeServerUrl()}/api/method/aqarpro.api.webhooks.direct_inquiry`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'X-Aqar-Timestamp': timestamp, 'X-Aqar-Signature': signature},
    body,
  });
  if (!res.ok) return NextResponse.json({error: 'Your enquiry could not be delivered. Please try again.'}, {status: 502});
  return NextResponse.json({ok: true});
}
