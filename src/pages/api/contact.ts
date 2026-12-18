import type { APIRoute } from 'astro';

// Endpoint del formulario de contacto (src/components/Contact.astro). Corre como funcion serverless de
// Vercel; el resto del sitio es estatico. Es un formulario publico sin usuario autenticado: lo unico que
// separa este endpoint de un bot de spam es el token de Cloudflare Turnstile, que se verifica aqui contra
// Cloudflare antes de enviar el correo con Resend. Nunca aceptar una solicitud sin un token valido.
//
// Mismo esquema que la landing de Grecotech (src/pages/api/contact.ts en grecotech-landing).
//
// Variables de entorno (Vercel > Settings > Environment Variables):
//   TURNSTILE_SECRET_KEY  (Secret) secret key del widget Turnstile de Cognitex Labs
//   RESEND_API_KEY        (Secret) API key de Resend
//   CONTACT_TO_EMAIL      buzon(es) que reciben las solicitudes, separados por coma
//   CONTACT_FROM_EMAIL    remitente en un dominio verificado en Resend
export const prerender = false;

const MAX_LENGTHS = { name: 120, email: 200, message: 4000 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = keyof typeof MAX_LENGTHS;

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid JSON body' }, 400);
  }

  const fields = Object.fromEntries(
    (Object.keys(MAX_LENGTHS) as Field[]).map((key) => [key, String(body[key] ?? '').trim()])
  ) as Record<Field, string>;
  const turnstileToken = String(body.turnstileToken ?? '');

  if (!fields.name || !fields.email || !fields.message || !turnstileToken) {
    return json({ error: 'missing required fields' }, 400);
  }
  if ((Object.keys(MAX_LENGTHS) as Field[]).some((key) => fields[key].length > MAX_LENGTHS[key])) {
    return json({ error: 'field too long' }, 400);
  }
  if (!EMAIL_PATTERN.test(fields.email)) {
    return json({ error: 'invalid email' }, 400);
  }

  const { TURNSTILE_SECRET_KEY, RESEND_API_KEY, CONTACT_TO_EMAIL, CONTACT_FROM_EMAIL } = import.meta.env;
  if (!TURNSTILE_SECRET_KEY || !RESEND_API_KEY || !CONTACT_TO_EMAIL || !CONTACT_FROM_EMAIL) {
    console.error('[api/contact] missing environment variables');
    return json({ error: 'contact form not configured' }, 500);
  }

  if (!(await verifyTurnstileToken(turnstileToken, TURNSTILE_SECRET_KEY, clientAddress))) {
    return json({ error: 'captcha verification failed' }, 400);
  }

  const html = `
    <h2>Nuevo mensaje desde cognitexlabs.net</h2>
    <table cellpadding="6">
      <tr><td><strong>Nombre</strong></td><td>${escapeHtml(fields.name)}</td></tr>
      <tr><td><strong>Email</strong></td><td>${escapeHtml(fields.email)}</td></tr>
    </table>
    <h3>Mensaje</h3>
    <p style="white-space:pre-wrap">${escapeHtml(fields.message)}</p>`;

  const text = [`Nombre: ${fields.name}`, `Email: ${fields.email}`, '', 'Mensaje:', fields.message].join('\n');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: CONTACT_FROM_EMAIL,
      to: CONTACT_TO_EMAIL.split(',').map((email: string) => email.trim()),
      reply_to: fields.email,
      subject: `Nuevo mensaje de contacto: ${fields.name}`,
      html,
      text,
    }),
  });

  if (!response.ok) {
    console.error(`[api/contact] resend HTTP ${response.status}: ${await response.text()}`);
    return json({ error: 'failed to send message' }, 502);
  }

  return json({ ok: true });
};

async function verifyTurnstileToken(token: string, secret: string, remoteIp: string | undefined): Promise<boolean> {
  const params = new URLSearchParams({ secret, response: token });
  if (remoteIp) params.set('remoteip', remoteIp);

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    if (!response.ok) {
      console.error(`[api/contact] turnstile siteverify HTTP ${response.status}`);
      return false;
    }
    const result = await response.json();
    return result.success === true;
  } catch (error) {
    console.error('[api/contact] turnstile siteverify request failed', error);
    return false;
  }
}
