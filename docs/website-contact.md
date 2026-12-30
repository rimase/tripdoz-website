# Website contact form

The public website form submits over HTTPS to the `website-contact` Supabase Edge Function in the existing Tripdoz production project. It is independent of Supabase Auth email and the application.

- Cloudflare Turnstile widget: Tripdoz website contact; allowed hostname tripdoz.com (the function accepts only tripdoz.com and www.tripdoz.com), action `contact`.
- Resend sending-only key scoped to the verified tripdoz.com domain, named Tripdoz Website Contact.
- Edge Function secrets: `TRIPDOZ_CONTACT_RESEND_KEY` and `TRIPDOZ_CONTACT_TURNSTILE_SECRET`. Keep their values in Supabase secrets only.
- Mail: website@tripdoz.com to hello@tripdoz.com; visitor address is Reply-To. No database writes.
- Deploy source at `supabase/functions/website-contact/index.ts` as `website-contact` with JWT verification disabled; the handler exclusively sends mail after validating a single-use Turnstile token, hostname and action. CORS only allows the website origins; CORS is not authentication.
- The server validates required values, inquiry allowlist, body size, email/header input and a honeypot. The frontend retains fields on failed delivery and retries with a fresh Turnstile token. Resend idempotency protects retries of unchanged content.
- Verify live submissions from the contact page and check the destination inbox. Monitor Resend sending limits, which are shared with existing transactional email, and add durable rate limits if abuse warrants it. No plan upgrades are required for setup.

Never expose API keys or Turnstile secrets in HTML, client JavaScript, GitHub, or logs.
