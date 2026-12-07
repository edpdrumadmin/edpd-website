import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createClient } from '@sanity/client';

type MemberRole = 'leader' | 'chorister';

interface SeedMember {
  name: string;
  roles: MemberRole[];
}

const WORSHIP_TEAM: readonly SeedMember[] = [
  { name: 'Fr Garbi', roles: ['leader', 'chorister'] },
  { name: 'Sr Dieuvanie', roles: ['leader', 'chorister'] },
  { name: 'Fr Wilkin', roles: ['leader', 'chorister'] },
  { name: 'Sr Maria', roles: ['leader', 'chorister'] },
  { name: 'Fr Robert', roles: ['leader', 'chorister'] },
  { name: 'Sr Widmie', roles: ['leader'] },
  { name: 'Sr Kémipha', roles: ['leader'] },
  { name: 'Sr Rosemith', roles: ['leader'] },
  { name: 'Fr Josué', roles: ['chorister'] },
  { name: 'Fr Mario', roles: ['chorister'] },
  { name: 'Sr Frédeline', roles: ['chorister'] },
  { name: 'Sr Suzeline', roles: ['chorister'] },
  { name: 'Sr Angel', roles: ['chorister'] },
  { name: 'Sr Nadège', roles: ['chorister'] },
  { name: 'Fr Kerdanorv', roles: ['chorister'] },
  { name: 'Sr Darline', roles: ['chorister'] },
  { name: 'Sr Saintana', roles: ['chorister'] },
  { name: 'Sr Yveline', roles: ['chorister'] },
  { name: 'Sr Rebecca', roles: ['chorister'] },
];

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), '.env.local');
  let raw: string;

  try {
    raw = readFileSync(envPath, 'utf8');
  } catch {
    return;
  }

  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }

    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function toMemberId(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return `worshipMember-${slug}`;
}

async function main() {
  loadEnvLocal();

  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production';
  const apiVersion = process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2026-01-01';
  const token = process.env.SANITY_API_WRITE_TOKEN;

  const missing: string[] = [];
  if (!projectId) missing.push('NEXT_PUBLIC_SANITY_PROJECT_ID');
  if (!dataset) missing.push('NEXT_PUBLIC_SANITY_DATASET');
  if (!token) missing.push('SANITY_API_WRITE_TOKEN');

  if (missing.length > 0) {
    console.error(
      `Variables manquantes dans .env.local : ${missing.join(', ')}`,
    );
    process.exit(1);
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion,
    token,
    useCdn: false,
  });

  console.log(
    `Import de ${WORSHIP_TEAM.length} membres dans Sanity (${projectId}/${dataset})...`,
  );

  const transaction = client.transaction();

  for (const member of WORSHIP_TEAM) {
    const _id = toMemberId(member.name);
    transaction.createOrReplace({
      _id,
      _type: 'worshipMember',
      name: member.name,
      roles: member.roles,
      active: true,
    });
  }

  await transaction.commit();

  for (const member of WORSHIP_TEAM) {
    console.log(
      `  ✓ ${member.name} [${member.roles.join(', ')}] (${toMemberId(member.name)})`,
    );
  }

  console.log(
    `\nImport terminé : ${WORSHIP_TEAM.length} membres de l'équipe de louange créés ou mis à jour.`,
  );
}

main().catch((error) => {
  console.error("Erreur lors de l'import de l'équipe de louange :", error);
  process.exit(1);
});
