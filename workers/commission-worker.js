/**
 * DOCI — Design Commission & Order Brief Worker
 * Standalone, zero-dependency Cloudflare Worker for https://rydhx.art
 *
 * Required Environment Secrets (Cloudflare Dashboard -> Settings -> Variables and Secrets, or Wrangler):
 *   - RESEND_API_KEY : Resend API key with sending permission for `rydhx.art`
 *   - OWNER_EMAIL    : Ridho's personal inbox (e.g. yourname@gmail.com)
 *
 * Endpoints:
 *   - OPTIONS * : Strict CORS preflight
 *   - POST    * : Validates brief, checks honeypot, dispatches Owner + Client dark-mode HTML emails
 */

const ALLOWED_ORIGINS = new Set([
  'https://rydhx.art',
  'https://www.rydhx.art',
  'http://localhost:5173',
  'http://localhost:4173',
]);

const RESEND_ENDPOINT = 'https://api.resend.com/emails';
const TICKET_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BODY_BYTES = 32_768;

const LIMITS = {
  name: 120,
  email: 160,
  service: 100,
  budget: 80,
  deadline: 120,
  briefMin: 10,
  briefMax: 4000,
  referenceUrl: 500,
};

function buildCorsHeaders(origin) {
  const headers = {
    Vary: 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

function jsonResponse(body, status, origin) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...buildCorsHeaders(origin),
    },
  });
}

function generateTicketId() {
  const year = new Date().getUTCFullYear();
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += TICKET_ALPHABET[bytes[i] % TICKET_ALPHABET.length];
  }
  return `DOCI-${year}-${suffix}`;
}

function cleanSingleLine(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function cleanMultiLine(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim().slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatBriefHtml(brief) {
  return escapeHtml(brief).replace(/\n/g, '<br />');
}

function normalizeHttpUrl(raw) {
  if (typeof raw !== 'string') return { ok: true, value: '' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: '' };
  if (trimmed.length > LIMITS.referenceUrl) {
    return { ok: false, error: `Reference URL must be ${LIMITS.referenceUrl} characters or fewer.` };
  }

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, error: 'Reference URL must use http or https.' };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'Reference URL is not a valid link.' };
  }
}

function formatTimestampWib() {
  try {
    return (
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(new Date()) + ' WIB (UTC+7)'
    );
  } catch {
    return new Date().toISOString();
  }
}

function renderOwnerEmailHtml(data) {
  const { ticketId, name, email, service, budget, deadline, brief, referenceUrl, timestamp } = data;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeService = escapeHtml(service);
  const safeBudget = escapeHtml(budget);
  const safeDeadline = escapeHtml(deadline);
  const safeTicket = escapeHtml(ticketId);
  const safeTimestamp = escapeHtml(timestamp);
  const safeRef = referenceUrl ? escapeHtml(referenceUrl) : '';

  const referenceCell = safeRef
    ? `<a href="${safeRef}" target="_blank" rel="noopener noreferrer" style="color:#B8F200;text-decoration:underline;word-break:break-all;">${safeRef} ↗</a>`
    : `<span style="color:#7A7A78;">— NONE PROVIDED</span>`;

  return `<!DOCTYPE html>
<html lang="en" style="color-scheme:dark;">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>New Order #${safeTicket}</title>
</head>
<body style="margin:0;padding:0;background-color:#0E0E0E;color:#F4F4F2;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0E0E0E;margin:0;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#161616;border:1px solid #2A2A2A;border-radius:0px;">
          <tr>
            <td style="height:3px;background-color:#B8F200;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <tr>
            <td style="padding:16px 24px;border-bottom:1px solid #2A2A2A;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#B8F200;">
                    DOCI // INCOMING ORDER BRIEF
                  </td>
                  <td align="right" style="font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#FF1675;">
                    <span style="display:inline-block;width:8px;height:8px;background-color:#FF1675;border-radius:50%;vertical-align:middle;margin-right:6px;"></span>ACTION REQUIRED
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:24px 24px 20px 24px;border-bottom:1px solid #2A2A2A;">
              <div style="display:inline-block;background-color:#B8F200;color:#0E0E0E;padding:5px 10px;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;border-radius:0px;">
                #${safeTicket}
              </div>
              <h1 style="margin:14px 0 6px 0;font-size:24px;line-height:1.15;font-weight:800;letter-spacing:-0.03em;text-transform:uppercase;color:#F4F4F2;">
                ${safeService}
              </h1>
              <p style="margin:0;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:12px;color:#9E9E9B;letter-spacing:0.06em;text-transform:uppercase;">
                LOGGED // ${safeTimestamp}
              </p>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 24px;border-bottom:1px solid #2A2A2A;">
              <div style="margin:0 0 12px 0;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#B8F200;">
                01 // CLIENT &amp; SCOPE PARAMETERS
              </div>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #2A2A2A;border-collapse:collapse;">
                <tr>
                  <td width="34%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">CLIENT</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-size:14px;font-weight:700;color:#F4F4F2;">${safeName}</td>
                </tr>
                <tr>
                  <td width="34%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">REPLY EMAIL</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-size:14px;"><a href="mailto:${safeEmail}" style="color:#B8F200;text-decoration:underline;">${safeEmail}</a></td>
                </tr>
                <tr>
                  <td width="34%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">SERVICE</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-size:14px;color:#F4F4F2;">${safeService}</td>
                </tr>
                <tr>
                  <td width="34%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">EST. BUDGET</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:14px;font-weight:700;color:#B8F200;">${safeBudget}</td>
                </tr>
                <tr>
                  <td width="34%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">DEADLINE</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-size:14px;color:#F4F4F2;">${safeDeadline}</td>
                </tr>
                <tr>
                  <td width="34%" style="padding:11px 14px;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">REFERENCE</td>
                  <td style="padding:11px 14px;font-size:13px;">${referenceCell}</td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 24px;">
              <div style="margin:0 0 10px 0;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#B8F200;">
                02 // PROJECT BRIEF
              </div>
              <div style="background-color:#0E0E0E;border:1px solid #2A2A2A;border-radius:0px;padding:16px;font-size:14px;line-height:1.65;color:#F4F4F2;">
                ${formatBriefHtml(brief)}
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:14px 24px;background-color:#0E0E0E;border-top:1px solid #2A2A2A;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;color:#9E9E9B;letter-spacing:0.06em;">
              Hit <strong style="color:#F4F4F2;">Reply</strong> directly in your mail client to respond to ${safeName} (${safeEmail}).
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderOwnerEmailText(data) {
  const { ticketId, name, email, service, budget, deadline, brief, referenceUrl, timestamp } = data;
  return [
    `NEW ORDER #${ticketId}`,
    `Logged: ${timestamp}`,
    `----------------------------------------`,
    `Client   : ${name}`,
    `Email    : ${email}`,
    `Service  : ${service}`,
    `Budget   : ${budget}`,
    `Deadline : ${deadline}`,
    `Ref URL  : ${referenceUrl || 'None provided'}`,
    `----------------------------------------`,
    `PROJECT BRIEF:`,
    brief,
    `----------------------------------------`,
    `Reply directly to this email to contact ${name}.`,
  ].join('\n');
}

function renderClientEmailHtml(data) {
  const { ticketId, name, email, service, budget, deadline, brief, referenceUrl, timestamp } = data;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeService = escapeHtml(service);
  const safeBudget = escapeHtml(budget);
  const safeDeadline = escapeHtml(deadline);
  const safeTicket = escapeHtml(ticketId);
  const safeTimestamp = escapeHtml(timestamp);
  const safeRef = referenceUrl ? escapeHtml(referenceUrl) : '';

  const referenceRow = safeRef
    ? `<tr>
        <td width="36%" style="padding:11px 14px;border-top:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">REFERENCE</td>
        <td style="padding:11px 14px;border-top:1px solid #2A2A2A;font-size:13px;"><a href="${safeRef}" target="_blank" rel="noopener noreferrer" style="color:#B8F200;text-decoration:underline;word-break:break-all;">${safeRef} ↗</a></td>
      </tr>`
    : '';

  return `<!DOCTYPE html>
<html lang="en" style="color-scheme:dark;">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="supported-color-schemes" content="dark" />
  <title>Transmission Confirmed — Order #${safeTicket}</title>
</head>
<body style="margin:0;padding:0;background-color:#0E0E0E;color:#F4F4F2;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0E0E0E;margin:0;padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#161616;border:1px solid #2A2A2A;border-radius:0px;">
          <tr>
            <td style="height:3px;background-color:#B8F200;font-size:0;line-height:0;">&nbsp;</td>
          </tr>

          <tr>
            <td style="padding:16px 24px;border-bottom:1px solid #2A2A2A;background-color:#0E0E0E;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#F4F4F2;">
                    DOCI STUDIO <span style="color:#5E5E5C;">//</span> RYDHX.ART
                  </td>
                  <td align="right" style="font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#FF1675;">
                    <span style="display:inline-block;width:8px;height:8px;background-color:#FF1675;border-radius:50%;vertical-align:middle;margin-right:6px;"></span>RECEIVED
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:28px 24px 24px 24px;border-bottom:1px solid #2A2A2A;">
              <div style="display:inline-block;background-color:#B8F200;color:#0E0E0E;padding:6px 12px;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;border-radius:0px;">
                ORDER TICKET // #${safeTicket}
              </div>

              <h1 style="margin:18px 0 10px 0;font-size:28px;line-height:1.05;font-weight:800;letter-spacing:-0.04em;text-transform:uppercase;color:#F4F4F2;">
                TRANSMISSION CONFIRMED<span style="color:#FF1675;">.</span>
              </h1>

              <p style="margin:0 0 16px 0;font-size:15px;line-height:1.6;color:#D6D6D2;">
                Hi <strong style="color:#F4F4F2;">${safeName}</strong> — your project brief has been locked into the DOCI dispatch queue.
              </p>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#0E0E0E;border:1px solid #2A2A2A;border-left:3px solid #B8F200;border-radius:0px;">
                <tr>
                  <td style="padding:12px 16px;font-size:14px;line-height:1.5;color:#F4F4F2;">
                    Ridho will review your brief and respond within 24 hours.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 24px;border-bottom:1px solid #2A2A2A;">
              <div style="margin:0 0 12px 0;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#B8F200;">
                01 // BRIEF RECEIPT SUMMARY
              </div>

              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border:1px solid #2A2A2A;border-collapse:collapse;border-radius:0px;">
                <tr>
                  <td width="36%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">TICKET ID</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:13px;font-weight:700;color:#B8F200;">#${safeTicket}</td>
                </tr>
                <tr>
                  <td width="36%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">CLIENT</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-size:14px;color:#F4F4F2;">${safeName} (${safeEmail})</td>
                </tr>
                <tr>
                  <td width="36%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">SERVICE</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-size:14px;font-weight:700;color:#F4F4F2;">${safeService}</td>
                </tr>
                <tr>
                  <td width="36%" style="padding:11px 14px;border-bottom:1px solid #2A2A2A;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">EST. BUDGET</td>
                  <td style="padding:11px 14px;border-bottom:1px solid #2A2A2A;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:14px;font-weight:700;color:#B8F200;">${safeBudget}</td>
                </tr>
                <tr>
                  <td width="36%" style="padding:11px 14px;border-right:1px solid #2A2A2A;background-color:#0E0E0E;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#9E9E9B;">DEADLINE</td>
                  <td style="padding:11px 14px;font-size:14px;color:#F4F4F2;">${safeDeadline}</td>
                </tr>
                ${referenceRow}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 24px;border-bottom:1px solid #2A2A2A;">
              <div style="margin:0 0 10px 0;font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#B8F200;">
                02 // YOUR SUBMITTED BRIEF
              </div>
              <div style="background-color:#0E0E0E;border:1px solid #2A2A2A;border-radius:0px;padding:16px;font-size:14px;line-height:1.65;color:#E4E4E0;">
                ${formatBriefHtml(brief)}
              </div>
            </td>
          </tr>

          <tr>
            <td style="padding:18px 24px;background-color:#0E0E0E;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;line-height:1.6;letter-spacing:0.08em;text-transform:uppercase;color:#8E8E8A;">
                    LOGGED ${safeTimestamp}<br />
                    -6.9175° S // 107.6191° E — BANDUNG, ID
                  </td>
                  <td align="right" valign="bottom" style="font-family:'Space Grotesk',Consolas,'Courier New',monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">
                    <a href="https://rydhx.art" target="_blank" rel="noopener noreferrer" style="color:#B8F200;text-decoration:none;">RYDHX.ART ↗</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderClientEmailText(data) {
  const { ticketId, name, service, budget, deadline, brief, referenceUrl, timestamp } = data;
  const lines = [
    `TRANSMISSION CONFIRMED // ORDER #${ticketId} — DOCI`,
    `Status: RECEIVED (${timestamp})`,
    ``,
    `Hi ${name},`,
    `Ridho will review your brief and respond within 24 hours.`,
    ``,
    `01 // BRIEF RECEIPT SUMMARY`,
    `- Ticket ID : #${ticketId}`,
    `- Service   : ${service}`,
    `- Budget    : ${budget}`,
    `- Deadline  : ${deadline}`,
  ];
  if (referenceUrl) {
    lines.push(`- Reference : ${referenceUrl}`);
  }
  lines.push(
    ``,
    `02 // YOUR SUBMITTED BRIEF`,
    brief,
    ``,
    `--`,
    `DOCI Studio — Bandung, ID (https://rydhx.art)`,
    `Reply directly to this email if you need to append additional files or notes.`
  );
  return lines.join('\n');
}

async function sendResendEmail(apiKey, payload) {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch(RESEND_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      return { ok: true };
    }

    // Retry once after 650ms if Resend rate-limits concurrent bursts (HTTP 429)
    if (response.status === 429 && attempt === 0) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      continue;
    }

    const errorBody = await response.text().catch(() => '');
    return {
      ok: false,
      status: response.status,
      detail: errorBody,
    };
  }

  return { ok: false, status: 429, detail: 'Rate limit exceeded' };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';

    // 1. Handle CORS Preflight
    if (request.method === 'OPTIONS') {
      if (!origin || !ALLOWED_ORIGINS.has(origin)) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(origin),
      });
    }

    // 2. Enforce POST & Allowed Origin
    if (request.method !== 'POST') {
      return jsonResponse({ ok: false, error: 'Method not allowed.' }, 405, origin);
    }

    if (!origin || !ALLOWED_ORIGINS.has(origin)) {
      return jsonResponse({ ok: false, error: 'Origin not permitted.' }, 403, '');
    }

    // 3. Guard Body Size & Parse JSON
    const contentLength = Number(request.headers.get('Content-Length') || '0');
    if (contentLength > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload too large.' }, 413, origin);
    }

    let rawBody = '';
    try {
      rawBody = await request.text();
    } catch {
      return jsonResponse({ ok: false, error: 'Unable to read request body.' }, 400, origin);
    }

    if (rawBody.length > MAX_BODY_BYTES) {
      return jsonResponse({ ok: false, error: 'Payload too large.' }, 413, origin);
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON payload.' }, 400, origin);
    }

    if (!payload || typeof payload !== 'object') {
      return jsonResponse({ ok: false, error: 'Invalid request payload.' }, 400, origin);
    }

    // 4. Silent Honeypot Check (`website` hidden input)
    if (typeof payload.website === 'string' && payload.website.trim().length > 0) {
      return jsonResponse({ ok: true, ticketId: generateTicketId() }, 200, origin);
    }
    if (payload.website !== undefined && payload.website !== null && payload.website !== '') {
      return jsonResponse({ ok: true, ticketId: generateTicketId() }, 200, origin);
    }

    // 5. Sanitize & Validate Brief Fields
    const name = cleanSingleLine(payload.name, LIMITS.name);
    const email = cleanSingleLine(payload.email, LIMITS.email).toLowerCase();
    const service = cleanSingleLine(payload.service, LIMITS.service);
    const budget = cleanSingleLine(payload.budget, LIMITS.budget);
    const deadline = cleanSingleLine(payload.deadline, LIMITS.deadline);
    const brief = cleanMultiLine(payload.brief, LIMITS.briefMax);
    const refCheck = normalizeHttpUrl(payload.referenceUrl);

    if (!name || name.length < 2) {
      return jsonResponse({ ok: false, error: 'Please enter your name.' }, 400, origin);
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400, origin);
    }
    if (!service) {
      return jsonResponse({ ok: false, error: 'Please select a service category.' }, 400, origin);
    }
    if (!budget) {
      return jsonResponse({ ok: false, error: 'Please select an estimated budget.' }, 400, origin);
    }
    if (!deadline) {
      return jsonResponse({ ok: false, error: 'Please specify a target deadline.' }, 400, origin);
    }
    if (!brief || brief.length < LIMITS.briefMin) {
      return jsonResponse(
        { ok: false, error: `Please provide a brief of at least ${LIMITS.briefMin} characters.` },
        400,
        origin
      );
    }
    if (!refCheck.ok) {
      return jsonResponse({ ok: false, error: refCheck.error }, 400, origin);
    }

    // 6. Verify Worker Secrets
    if (!env || !env.RESEND_API_KEY || !env.OWNER_EMAIL) {
      console.error('Missing RESEND_API_KEY or OWNER_EMAIL secret in Worker environment.');
      return jsonResponse(
        { ok: false, error: 'Dispatch service is not configured yet.' },
        500,
        origin
      );
    }

    const ticketId = generateTicketId();
    const timestamp = formatTimestampWib();
    const orderData = {
      ticketId,
      name,
      email,
      service,
      budget,
      deadline,
      brief,
      referenceUrl: refCheck.value,
      timestamp,
    };

    // 7. Dispatch Dual Dark-Mode Emails via Resend
    const ownerEmailPayload = {
      from: 'DOCI Orders <orders@rydhx.art>',
      to: [env.OWNER_EMAIL],
      reply_to: email,
      subject: `[NEW ORDER #${ticketId}] ${service} — ${name} (${budget})`,
      html: renderOwnerEmailHtml(orderData),
      text: renderOwnerEmailText(orderData),
    };

    const clientEmailPayload = {
      from: 'DOCI Studio <orders@rydhx.art>',
      to: [email],
      reply_to: env.OWNER_EMAIL,
      subject: `TRANSMISSION CONFIRMED // Order #${ticketId} — DOCI`,
      html: renderClientEmailHtml(orderData),
      text: renderClientEmailText(orderData),
    };

    try {
      const [ownerResult, clientResult] = await Promise.all([
        sendResendEmail(env.RESEND_API_KEY, ownerEmailPayload),
        sendResendEmail(env.RESEND_API_KEY, clientEmailPayload),
      ]);

      if (!ownerResult.ok) {
        console.error('Owner email dispatch failed:', ownerResult.status, ownerResult.detail);
        return jsonResponse(
          { ok: false, error: 'Failed to dispatch order brief. Please try again shortly.' },
          502,
          origin
        );
      }

      if (!clientResult.ok) {
        // Log non-fatal client receipt warning if owner already received the lead
        console.warn('Client receipt dispatch warning:', clientResult.status, clientResult.detail);
      }

      return jsonResponse({ ok: true, ticketId }, 200, origin);
    } catch (err) {
      console.error('Unexpected Resend fetch error:', err);
      return jsonResponse(
        { ok: false, error: 'Network error while dispatching brief. Please retry.' },
        502,
        origin
      );
    }
  },
};
