import { NextResponse } from 'next/server';
import { createClient } from 'next-sanity';
import { apiVersion, dataset, isSanityConfigured, projectId } from '@/sanity/env';

interface AffiliationPayload {
  lastName?: unknown;
  firstName?: unknown;
  sex?: unknown;
  birthDate?: unknown;
  birthPlace?: unknown;
  currentAddress?: unknown;
  email?: unknown;
  phone?: unknown;
  referenceInfo?: unknown;
  maritalStatus?: unknown;
  baptismDate?: unknown;
  baptismPlace?: unknown;
  lastChurch?: unknown;
  lastPastorName?: unknown;
  lastPastorPhone?: unknown;
  hadMinistry?: unknown;
  ministryName?: unknown;
  lastRole?: unknown;
  salvationDate?: unknown;
  membershipCourseInstructor?: unknown;
  commitmentAccepted?: unknown;
  electronicSignature?: unknown;
  signatureDate?: unknown;
  locale?: unknown;
  website?: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_RECIPIENT = 'edpdrumadmin@gmail.com';
const DEFAULT_FROM = 'EDPD Site Web <onboarding@resend.dev>';

function clean(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request: Request) {
  let payload: AffiliationPayload;

  try {
    payload = (await request.json()) as AffiliationPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid JSON payload' },
      { status: 400 },
    );
  }

  // Anti-spam honeypot
  if (clean(payload.website, 200).length > 0) {
    return NextResponse.json({ ok: true });
  }

  const lastName = clean(payload.lastName, 100);
  const firstName = clean(payload.firstName, 100);
  const sex = clean(payload.sex, 40);
  const birthDate = clean(payload.birthDate, 40);
  const birthPlace = clean(payload.birthPlace, 140);
  const currentAddress = clean(payload.currentAddress, 240);
  const email = clean(payload.email, 160).toLowerCase();
  const phone = clean(payload.phone, 60);
  const referenceInfo = clean(payload.referenceInfo, 180);
  const maritalStatus = clean(payload.maritalStatus, 80);

  const baptismDate = clean(payload.baptismDate, 80);
  const baptismPlace = clean(payload.baptismPlace, 180);
  const lastChurch = clean(payload.lastChurch, 180);
  const lastPastorName = clean(payload.lastPastorName, 120);
  const lastPastorPhone = clean(payload.lastPastorPhone, 60);
  const hadMinistry = Boolean(payload.hadMinistry);
  const ministryName = hadMinistry ? clean(payload.ministryName, 160) : '';
  const lastRole = hadMinistry ? clean(payload.lastRole, 160) : '';

  const salvationDate = clean(payload.salvationDate, 80);
  const membershipCourseInstructor = clean(
    payload.membershipCourseInstructor,
    140,
  );
  const commitmentAccepted = Boolean(payload.commitmentAccepted);
  const electronicSignature = clean(payload.electronicSignature, 140);
  const signatureDate = clean(payload.signatureDate, 40);
  const locale = clean(payload.locale, 12) || 'fr';

  if (
    lastName.length < 1 ||
    firstName.length < 1 ||
    !EMAIL_REGEX.test(email) ||
    phone.length < 5 ||
    currentAddress.length < 3 ||
    !commitmentAccepted ||
    electronicSignature.length < 2
  ) {
    return NextResponse.json(
      { ok: false, error: 'Missing or invalid required fields' },
      { status: 400 },
    );
  }

  const submittedAt = new Date().toISOString();
  const fullName = `${firstName} ${lastName}`.trim();

  const sanityWriteToken = process.env.SANITY_API_WRITE_TOKEN?.trim();
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const recipientEmail =
    process.env.CONTACT_RECIPIENT_EMAIL?.trim() || DEFAULT_RECIPIENT;
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim() || DEFAULT_FROM;

  const deliveredChannels: string[] = [];
  const errors: string[] = [];

  /* 1. Save official affiliationSubmission document in Sanity Studio */
  if (sanityWriteToken && isSanityConfigured && projectId) {
    try {
      const writeClient = createClient({
        projectId,
        dataset,
        apiVersion,
        useCdn: false,
        token: sanityWriteToken,
      });

      await writeClient.create({
        _type: 'affiliationSubmission',
        lastName,
        firstName,
        sex: sex || undefined,
        birthDate: birthDate || undefined,
        birthPlace: birthPlace || undefined,
        currentAddress,
        email,
        phone,
        referenceInfo: referenceInfo || undefined,
        maritalStatus: maritalStatus || undefined,
        baptismDate: baptismDate || undefined,
        baptismPlace: baptismPlace || undefined,
        lastChurch: lastChurch || undefined,
        lastPastorName: lastPastorName || undefined,
        lastPastorPhone: lastPastorPhone || undefined,
        hadMinistry,
        ministryName: ministryName || undefined,
        lastRole: lastRole || undefined,
        salvationDate: salvationDate || undefined,
        membershipCourseInstructor: membershipCourseInstructor || undefined,
        commitmentAccepted: true,
        electronicSignature,
        signatureDate: signatureDate || submittedAt.slice(0, 10),
        locale,
        submittedAt,
        status: 'pending',
      });

      deliveredChannels.push('sanity');
    } catch (err) {
      errors.push(
        `Sanity write error: ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }
  }

  /* 2. Send email notification to edpdrumadmin@gmail.com via Resend when configured */
  if (resendApiKey) {
    try {
      const rows: Array<[string, string]> = [
        ['Nom et Prénom', fullName],
        ['Sexe', sex || '—'],
        ['Date de naissance', birthDate || '—'],
        ['Lieu de naissance', birthPlace || '—'],
        ['Adresse civique actuelle', currentAddress],
        ['Courriel', email],
        ['Téléphone', phone],
        ['Référence', referenceInfo || '—'],
        ['Statut matrimonial', maritalStatus || '—'],
        ['Baptême (Lieu)', baptismPlace || '—'],
        ['Baptême (Date)', baptismDate || '—'],
        ['Dernière église fréquentée', lastChurch || '—'],
        ['Pasteur précédent', lastPastorName || '—'],
        ['Téléphone du pasteur', lastPastorPhone || '—'],
        ['Ministère exercé', hadMinistry ? `Oui — ${ministryName || 'Non précisé'}` : 'Non'],
        ['Dernière fonction', hadMinistry ? lastRole || '—' : '—'],
        ['Acceptation de Jésus-Christ', salvationDate || '—'],
        ['Cours membre suivi avec', membershipCourseInstructor || '—'],
        ['Engagement Hébreux 13:17', 'Accepté'],
        ['Signature électronique', `${electronicSignature} (${signatureDate || submittedAt.slice(0, 10)})`],
      ];

      const textBody = rows.map(([k, v]) => `${k} : ${v}`).join('\n');
      const htmlRows = rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding: 7px 10px 7px 0; border-bottom: 1px solid #e7e5e4; color: #64748b; width: 210px; vertical-align: top;">${escapeHtml(k)}</td><td style="padding: 7px 0; border-bottom: 1px solid #e7e5e4; color: #0f172a; font-weight: 500;">${escapeHtml(v)}</td></tr>`,
        )
        .join('');

      const htmlBody = `
        <div style="font-family: Georgia, serif; color: #0f172a; max-width: 640px; line-height: 1.55;">
          <p style="font-family: sans-serif; font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; color: #b45309; margin: 0 0 8px;">
            EDPD · Formulaire d'enregistrement et d'affiliation (Actes 5:14)
          </p>
          <h2 style="margin: 0 0 18px; font-size: 22px; color: #14122e;">
            Nouvelle demande d'affiliation — ${escapeHtml(fullName)}
          </h2>
          <table style="width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 13.5px;">
            ${htmlRows}
          </table>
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
          reply_to: email,
          subject: `[EDPD] Demande d'affiliation — ${fullName}`,
          text: textBody,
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
    console.error('[api/affiliation] All delivery channels failed:', errors);
    return NextResponse.json(
      { ok: false, error: 'Unable to submit affiliation form' },
      { status: 500 },
    );
  }

  if (configuredCount === 0) {
    console.info('[api/affiliation] Affiliation submission logged (no token configured):', {
      fullName,
      email,
      submittedAt,
    });
  } else if (errors.length > 0) {
    console.warn('[api/affiliation] Partial delivery warning:', errors);
  }

  return NextResponse.json({
    ok: true,
    delivered: deliveredChannels.length > 0 ? deliveredChannels : ['logged'],
  });
}
