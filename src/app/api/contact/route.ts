import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';

type ContactType = 'info' | 'prayer';

interface ContactPayload {
  requestType?: unknown;
  fullName?: unknown;
  email?: unknown;
  phone?: unknown;
  subject?: unknown;
  message?: unknown;
  prayerTopic?: unknown;
  isConfidential?: unknown;
  locale?: unknown;
  website?: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_RECIPIENT = 'edpdrumadmin@gmail.com';
const DEFAULT_FROM = 'EDPD Site Web <onboarding@resend.dev>';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export async function POST(request: Request) {
  let payload: ContactPayload;

  try {
    payload = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON payload' },
      { status: 400 },
    );
  }

  // Anti-spam honeypot: silently accept bot submissions without processing
  if (cleanString(payload.website, 200).length > 0) {
    return NextResponse.json({ ok: true });
  }

  const requestType: ContactType | null =
    payload.requestType === 'info' || payload.requestType === 'prayer'
      ? payload.requestType
      : null;

  if (!requestType) {
    return NextResponse.json(
      { ok: false, error: 'Invalid request type' },
      { status: 400 },
    );
  }

  const rawFullName = cleanString(payload.fullName, 120);
  const email = cleanString(payload.email, 160).toLowerCase();
  const phone = cleanString(payload.phone, 60);
  const subject = cleanString(payload.subject, 160);
  const message = cleanString(payload.message, 3000);
  const prayerTopic = cleanString(payload.prayerTopic, 3000) || message;
  const isConfidential = Boolean(payload.isConfidential);
  const locale = cleanString(payload.locale, 12) || 'fr';
  const submittedAt = new Date().toISOString();

  if (requestType === 'info') {
    if (
      rawFullName.length < 2 ||
      !EMAIL_REGEX.test(email) ||
      message.length < 5
    ) {
      return NextResponse.json(
        { ok: false, error: 'Missing or invalid required fields' },
        { status: 400 },
      );
    }
  } else {
    if (prayerTopic.length < 5) {
      return NextResponse.json(
        { ok: false, error: 'Prayer intention is required' },
        { status: 400 },
      );
    }
    if (email && !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid email address' },
        { status: 400 },
      );
    }
  }

  const fullName =
    rawFullName || (requestType === 'prayer' ? 'Anonyme' : rawFullName);

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  const recipientEmail =
    process.env.CONTACT_RECIPIENT_EMAIL?.trim() || DEFAULT_RECIPIENT;
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;

  const deliveredChannels: string[] = [];
  const errors: string[] = [];

  /* 1. Persist in Sanity Studio (infoRequest or prayerRequest) */
  if (sanityWriteToken && isSanityConfigured && projectId) {
    try {
      const writeClient = createClient({
        projectId,
        dataset,
        apiVersion,
        useCdn: false,
        token: sanityWriteToken,
      });

      if (requestType === 'info') {
        await writeClient.create({
          _type: 'infoRequest',
          fullName,
          email,
          phone: phone || undefined,
          subject: subject || undefined,
          message,
          status: 'nouveau',
          submittedAt,
        });
      } else {
        await writeClient.create({
          _type: 'prayerRequest',
          fullName,
          email: email || undefined,
          phone: phone || undefined,
          isConfidential,
          prayerTopic,
          status: 'a_prier',
          submittedAt,
        });
      }

      deliveredChannels.push('sanity');
    } catch (err) {
      errors.push(
        `Sanity write exception: ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }
  }

  /* 2. Send email notification via Resend REST API when configured */
  if (resendApiKey) {
    try {
      const isPrayer = requestType === 'prayer';
      const confidentialPrefix =
        isPrayer && isConfidential ? '[CONFIDENTIEL] ' : '';
      const typeLabel = isPrayer
        ? `${confidentialPrefix}Demande de prière`
        : "Demande d'information";
      const emailSubject = `[EDPD] ${typeLabel} — ${fullName}`;
      const bodyContent = isPrayer ? prayerTopic : message;

      const textLines = [
        `Type : ${typeLabel}`,
        `Nom complet : ${fullName}`,
        email ? `Courriel : ${email}` : null,
        phone ? `Téléphone : ${phone}` : null,
        !isPrayer && subject ? `Sujet : ${subject}` : null,
        isPrayer
          ? `Confidentialité : ${isConfidential ? 'Équipe pastorale uniquement (Confidentiel)' : 'Standard'}`
          : null,
        `Langue du site : ${locale.toUpperCase()}`,
        `Date : ${submittedAt}`,
        '',
        isPrayer ? 'Intention de prière :' : 'Message :',
        bodyContent,
      ].filter((line): line is string => line !== null);

      const htmlBody = `
        <div style="font-family: Georgia, serif; color: #0f172a; max-width: 600px; line-height: 1.6;">
          <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: #b45309; margin: 0 0 8px;">
            EDPD · Drummondville
          </p>
          <h2 style="margin: 0 0 16px; font-size: 22px; color: #14122e;">
            ${escapeHtml(typeLabel)}
          </h2>
          <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 14px; margin-bottom: 20px;">
            <tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4; color: #64748b; width: 160px;">Nom</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4; font-weight: 600;">${escapeHtml(fullName)}</td>
            </tr>
            ${
              email
                ? `<tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4; color: #64748b;">Courriel</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4;">${escapeHtml(email)}</td>
            </tr>`
                : ''
            }
            ${
              phone
                ? `<tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4; color: #64748b;">Téléphone</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4;">${escapeHtml(phone)}</td>
            </tr>`
                : ''
            }
            ${
              !isPrayer && subject
                ? `<tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4; color: #64748b;">Sujet</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4;">${escapeHtml(subject)}</td>
            </tr>`
                : ''
            }
            ${
              isPrayer && isConfidential
                ? `<tr>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4; color: #b45309; font-weight: 600;">Confidentialité</td>
              <td style="padding: 8px 0; border-bottom: 1px solid #e7e5e4; color: #b45309; font-weight: 600;">Équipe pastorale uniquement</td>
            </tr>`
                : ''
            }
          </table>
          <div style="background: #faf8f5; border-left: 2px solid #b45309; padding: 14px 16px; font-family: sans-serif; font-size: 14px; white-space: pre-wrap;">${escapeHtml(bodyContent)}</div>
        </div>
      `;

      const resendResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [recipientEmail],
          ...(email ? { reply_to: email } : {}),
          subject: emailSubject,
          text: textLines.join('\n'),
          html: htmlBody,
        }),
      });

      if (!resendResponse.ok) {
        const detail = await resendResponse.text();
        errors.push(`Resend error (${resendResponse.status}): ${detail}`);
      } else {
        deliveredChannels.push('resend');
      }
    } catch (err) {
      errors.push(
        `Resend exception: ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }
  }

  const configuredCount =
    (resendApiKey ? 1 : 0) +
    (sanityWriteToken && isSanityConfigured && projectId ? 1 : 0);

  if (configuredCount > 0 && deliveredChannels.length === 0) {
    console.error('[api/contact] All delivery channels failed:', errors);
    return NextResponse.json(
      { ok: false, error: 'Unable to deliver request' },
      { status: 500 },
    );
  }

  if (configuredCount === 0) {
    console.info('[api/contact] Request received (no write/mail token configured):', {
      requestType,
      fullName,
      isConfidential,
      submittedAt,
    });
  } else if (errors.length > 0) {
    console.warn('[api/contact] Partial delivery warning:', errors);
  }

  return NextResponse.json({
    ok: true,
    delivered: deliveredChannels.length > 0 ? deliveredChannels : ['logged'],
  });
}
