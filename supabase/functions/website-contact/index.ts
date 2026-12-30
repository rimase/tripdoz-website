// Tripdoz's public website contact endpoint. No database or auth changes.
// Public JWT verification is disabled; every POST requires a verified, single-use Turnstile token.
const ORIGINS = new Set(['https://tripdoz.com', 'https://www.tripdoz.com']);
const HOSTNAMES = new Set(['tripdoz.com', 'www.tripdoz.com']);
const INQUIRIES = new Set([
  'General question', 'App support', 'Place information correction',
  'Feedback or suggestion', 'Privacy request', 'Partnership',
]);
const MAX_BODY_BYTES = 30000;
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const HEADER_CONTROL = /[\u0000-\u001f\u007f]/;
const MESSAGE_CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

async function handleContact(req: Request): Promise<Response> {
  const origin = req.headers.get('origin') || '';
  const allowed = ORIGINS.has(origin);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
  };
  if (allowed) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  const json = (status: number, ok = false) =>
    new Response(JSON.stringify({ ok }), { status, headers });
  if (!allowed) return json(403);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return json(405);
  if (req.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return json(415);
  if (Number(req.headers.get('content-length') || 0) > MAX_BODY_BYTES) return json(413);

  const resendKey = Deno.env.get('TRIPDOZ_CONTACT_RESEND_KEY');
  const turnstileSecret = Deno.env.get('TRIPDOZ_CONTACT_TURNSTILE_SECRET');
  if (!resendKey || !turnstileSecret) return json(503);

  let data: Record<string, unknown>;
  try {
    const reader = req.body?.getReader();
    if (!reader) return json(400);
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let length = 0;
    let raw = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        return json(413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return json(400);
  } catch {
    return json(400);
  }

  const { name, email, inquiry, message, token, requestId, website } = data;
  if (website !== '') return json(400);
  if (typeof name !== 'string' || typeof email !== 'string' ||
      typeof inquiry !== 'string' || typeof message !== 'string' ||
      typeof requestId !== 'string' || !UUID.test(requestId)) return json(400);
  const n = name.trim();
  const e = email.trim();
  const m = message.trim();
  if (!n || n.length > 100 || HEADER_CONTROL.test(n) ||
      e.length > 150 || !EMAIL.test(e) || HEADER_CONTROL.test(e) ||
      !INQUIRIES.has(inquiry) || m.length < 10 || m.length > 5000 ||
      MESSAGE_CONTROL.test(m)) return json(400);
  if (typeof token !== 'string' || token.length < 1 || token.length > 2048) return json(403);

  // Never log visitor data, upstream provider response bodies or credentials.
  try {
    const verify = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: turnstileSecret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    if (!verify.ok) return json(503);
    const result = await verify.json();
    if (result.success !== true || !HOSTNAMES.has(result.hostname) || result.action !== 'contact') {
      return json(403);
    }

    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + resendKey,
        'Content-Type': 'application/json',
        'Idempotency-Key': 'tripdoz-website-contact/' + requestId,
      },
      body: JSON.stringify({
        from: 'Tripdoz Website <website@tripdoz.com>',
        to: ['hello@tripdoz.com'],
        reply_to: e,
        subject: 'TRIPDOZ: ' + inquiry,
        text: ['Name: ' + n, 'Email: ' + e, 'Inquiry: ' + inquiry, '', m].join('\n'),
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!sent.ok) return json(503);
    const resultEmail = await sent.json();
    if (typeof resultEmail.id !== 'string' || !resultEmail.id) return json(503);
    return json(200, true);
  } catch {
    return json(503);
  }
}

Deno.serve(handleContact);
