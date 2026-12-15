# EDPD — Église de Dieu de la Prophétie de Drummondville (`edpd.ca`)

Plateforme web officielle, bilingue (**français canadien `fr-CA`** / **anglais canadien `en-CA`**) et orientée services, de l'**Église de Dieu de la Prophétie de Drummondville** (480, rue Lessard, Saint-Nicéphore, QC J2A 2C9 — affiliée à COGOP Canada).

> **English overview:** Official bilingual (`fr-CA` / `en-CA`) modular web platform for the **Church of God of Prophecy of Drummondville** (`edpd.ca`). Built with Next.js 16 App Router, TypeScript, Tailwind CSS v4, `next-intl`, and Sanity CMS v3 (`/studio`), it unifies the public editorial website, a real-time online Live Service system, a member-protected worship workspace, and operational controls.

> **Architecture complète (SOA / RBAC / Mermaid) :** consultez **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** pour les diagrammes d'architecture en 4 couches, la cartographie des 5 services métier et la feuille de route de la console `/admin`.

---

## Stack technique & choix d'architecture

| Technologie | Rôle dans le projet | Pourquoi ce choix |
| --- | --- | --- |
| **Next.js 16 (App Router + Turbopack)** | Framework full-stack React, PPR (`cacheComponents: true`), middleware (`src/proxy.ts`) et Route Handlers API | Performances élevées sur mobile, pré-rendu hybride, invalidation ciblée (`revalidateTag` / `revalidatePath`) et sécurité côté serveur. |
| **TypeScript** | Typage statique strict (`src/`) | Sécurise les schémas Sanity, les requêtes GROQ, la logique horaire `America/Toronto` et les composants UI avant chaque build. |
| **Tailwind CSS v4** | Direction artistique éditoriale classique (`globals.css`) | Esthétique sobre et intemporelle (`Playfair Display` + `Geist`, filets `1px`, angles `rounded-sm`, zéro pastille pilule). |
| **next-intl (`fr` / `en`)** | Internationalisation bilingue (`localePrefix: 'as-needed'`) | URLs françaises épurées (`/`, `/nous-visiter`, `/don`) et équivalent anglais sous `/en/...`, avec sélecteur minimaliste sans drapeau `FR ⌄` / `EN ⌄`. |
| **Sanity CMS v3 (`/studio`)** | Couche de persistance & studio éditorial embarqué | 7 singletons et 10 collections permettant une gestion autonome des contenus, horaires, chants, programmes et requêtes. |
| **jsPDF** | Export PDF officiel côté client | Génère instantanément un fichier `PROGRAMME DU [DATE].pdf` fidèle au modèle officiel de l'église. |
| **Resend (optionnel)** | Notifications courriel transactionnelles | Achemine les demandes d'information, prières confidentielles et formulaires d'affiliation vers l'administration. |
| **GitHub & Vercel** | Gouvernance Git (`dev` → `main`) & déploiement continu | Aperçus automatiques par branche (Preview URLs) et déploiement HTTPS en production sur `edpd.ca`. |

---

## Structure du projet

```text
edpd-website/
├── docs/
│   ├── ARCHITECTURE.md           # Architecture SOA en 4 couches, diagrammes Mermaid & modèle RBAC /admin
│   ├── COLLEGUES_APERCU.md       # Fiche synthétique pour les collègues et responsables
│   ├── SANITY_ET_APIS.md         # Détails des schémas Sanity, CORS et endpoints API
│   └── GIT_ET_DEPLOIEMENT.md     # Procédures Git (dev -> main) et Vercel
├── src/
│   ├── proxy.ts                  # Middleware Next.js 16 (i18n, garde /plan-adoration & /programme, noindex)
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx        # Layout global (Header z-50, LiveServiceBanner global, Footer)
│   │   │   ├── page.tsx          # Accueil (HeroSlider, barre adresse/horaire/prière, 3 services)
│   │   │   ├── nos-services/     # Services présentiels, en ligne (GoToMeeting) & à domicile
│   │   │   ├── nous-visiter/     # Coordonnées, carte Google Maps, stationnement & culte des enfants
│   │   │   ├── nous-contacter/   # Formulaire 2 onglets : Information & Prière confidentielle
│   │   │   ├── notre-eglise/     # /foi-et-principes, /cadres, /affiliation
│   │   │   ├── chants/           # Recueil public des chants du dimanche (noindex)
│   │   │   ├── don/              # Virement Interac + Projet d'achat du local (PayPal & Interac)
│   │   │   ├── plan-adoration/   # Espace Culte protégé (équipe, tenue, tonalités, paroles)
│   │   │   ├── programme/        # Programme officiel du dimanche + export PDF (protégé)
│   │   │   ├── acces-membre/     # Déverrouillage code membre (cookie 60 jours)
│   │   │   ├── admin/            # Console opérationnelle RBAC (noindex, rôles live_operator/worship_leader/admin)
│   │   │   └── direct/           # Pilotage interne du Service en Direct (noindex, code admin)
│   │   ├── api/
│   │   │   ├── admin/auth/       # GET/POST/DELETE authentification RBAC signée (edpd_admin_session)
│   │   │   ├── live-control/     # GET/POST/DELETE pilotage temps réel du Service en Direct
│   │   │   ├── member-auth/      # POST/DELETE authentification espace Culte (60 jours)
│   │   │   ├── contact/          # POST enregistrement infoRequest / prayerRequest + Resend
│   │   │   └── affiliation/      # POST enregistrement affiliationSubmission + Resend
│   │   └── studio/[[...tool]]/   # Sanity Studio embarqué
│   ├── components/               # Composants par domaine (admin, home, layout, worship, chants, direct, forms, program, services, visit)
│   ├── lib/                      # Logique métier pure (adminAuth.ts, liveService.ts, memberAuth.ts, outfitColors.ts)
│   ├── i18n/                     # Traductions fr-CA.json, en-CA.json & routing next-intl
│   └── sanity/                   # Schémas (schemaTypes/), structure Studio et requêtes GROQ (lib/)
└── public/                       # Emblème, favicon et ressources statiques
```

---

## Les 5 Services Métier en bref

1. **Diffusion & Direct** : bandeau global **EN DIRECT** (`LiveServiceBanner` + barre compacte au défilement `z-40`) piloté automatiquement selon l'horaire hebdomadaire `America/Toronto` (*Lundi 19h–21h Prière*, *Samedi 09h–12h Jeûne*) ou manuellement depuis `/direct` (`/api/live-control`) avec arrêt automatique à l'heure de fin officielle (`endTime`).
2. **Louange & Répertoire** : `/plan-adoration` (protégé : palette de tenue `outfitColors.ts`, tonalités avec icône `Music2`, chants `Music`, lectures `BookOpen`, lecture plein écran avec navigation entre chants) et `/chants` (accès ouvert `noindex` pour l'assemblée).
3. **Liturgie & Programme** : `/programme` (protégé, saisi chaque semaine dans `sundayProgram`, Sainte-Cène conditionnelle, archives et export PDF) ainsi que les séries et leçons d'études bibliques.
4. **Relation Membres & Dons** : `/nous-contacter` (collections séparées `infoRequest` et `prayerRequest`), `/notre-eglise/affiliation` (`affiliationSubmission`) et `/don` (Virement Interac `edpd.direction@gmail.com`, reçus officiels et campagne PayPal `#projet-local`).
5. **Identité & Gouvernance** : accueil (`HeroSlider` PC/mobile), `/nos-services`, `/nous-visiter`, `/notre-eglise/foi-et-principes` (sommaire sticky) et `/notre-eglise/cadres`.

---

## Installation & développement local

### Prérequis
- **Node.js** `>= 20` (recommandé : `22 LTS`)
- **npm** `>= 10`
- Accès au projet Sanity (lecture + jeton d'écriture pour les formulaires et `/direct`)

### 1. Cloner le dépôt et installer les dépendances

```bash
git clone https://github.com/edpdrumadmin/edpd-website.git
cd edpd-website
git checkout dev
npm install
```

### 2. Configurer les variables d'environnement (`.env.local`)

Copiez `.env.example` vers `.env.local` puis renseignez les clés requises :

```bash
cp .env.example .env.local
```

```env
# --- Sanity CMS (Requis) ---
NEXT_PUBLIC_SANITY_PROJECT_ID=votre_project_id
NEXT_PUBLIC_SANITY_DATASET=production
NEXT_PUBLIC_SANITY_API_VERSION=2026-01-01

# Requis côté serveur pour les écritures API (/api/live-control, /api/contact, /api/affiliation)
# Ne jamais exposer côté client (sans préfixe NEXT_PUBLIC_)
SANITY_API_WRITE_TOKEN=

# Optionnel si le dataset Sanity est public en lecture
SANITY_API_READ_TOKEN=

# --- URL & Codes de repli (Optionnels — prioritaires dans Sanity siteSettings) ---
NEXT_PUBLIC_SITE_URL=http://localhost:3000
MEMBER_ACCESS_CODE=EDPD2026
LIVE_ADMIN_CODE=EDPD-DIRECT
ADMIN_SESSION_SECRET=

# --- Notifications courriel (Optionnel) ---
RESEND_API_KEY=
RESEND_FROM_EMAIL=
CONTACT_RECIPIENT_EMAIL=edpdrumadmin@gmail.com
```

### 3. Lancer le serveur local et vérifier la qualité

```bash
# Serveur de développement (http://localhost:3000 et http://localhost:3000/studio)
npm run dev

# Vérification ESLint et TypeScript
npm run lint
npx tsc --noEmit

# Build de production complet
npm run build
npm run start
```

---

## Gouvernance Git & Déploiement (`dev` → `main`)

Le dépôt `edpdrumadmin/edpd-website` suit un flux strict à deux branches :

- **`dev`** : branche d'intégration active pour tout développement et ajustement fonctionnel. Chaque push génère automatiquement une **Preview URL Vercel** pour validation visuelle (mobile & desktop) avant mise en ligne.
- **`main`** : branche de **production** (`edpd.ca`). Aucune modification directe n'y est effectuée : les évolutions sont validées sur `dev` (`npm run lint`, `npx tsc --noEmit`, `npm run build`), puis fusionnées dans `main` via Pull Request ou merge propre.

Pour le détail complet des déploiements Vercel et DNS, voir [docs/GIT_ET_DEPLOIEMENT.md](docs/GIT_ET_DEPLOIEMENT.md).

---

## Documentation détaillée (`docs/`)

- **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** — Architecture orientée services (SOA) en 4 couches, diagrammes Mermaid (`flowchart TB` et `sequenceDiagram`), matrice des 5 services métier, modèle RBAC `/admin` et conventions techniques.
- **[docs/COLLEGUES_APERCU.md](docs/COLLEGUES_APERCU.md)** — Fiche synthétique destinée aux collègues et responsables (accès `/studio`, APIs et cycle de mise en ligne).
- **[docs/SANITY_ET_APIS.md](docs/SANITY_ET_APIS.md)** — Référence détaillée des schémas Sanity, règles CORS, routes API et middleware (`src/proxy.ts`).
- **[docs/GIT_ET_DEPLOIEMENT.md](docs/GIT_ET_DEPLOIEMENT.md)** — Workflow Git (`dev` → `main`), déploiement continu sur Vercel, variables d'environnement et configuration DNS/SSL pour `edpd.ca`.
