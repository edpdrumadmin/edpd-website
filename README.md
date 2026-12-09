# EDPD — Église de Dieu de la Prophétie de Drummondville (`edpd.ca`)

Plateforme web officielle, bilingue (**français canadien `fr-CA`** / **anglais canadien `en-CA`**) et pilotée par CMS, de l'**Église de Dieu de la Prophétie de Drummondville** (affiliée à COGOP Canada).

> **English overview:** Official bilingual (`fr-CA` / `en-CA`) web platform for the **Church of God of Prophecy of Drummondville** (`edpd.ca`). Built with Next.js App Router, Tailwind CSS, `next-intl`, and an embedded Sanity Studio (`/studio`), it powers the public website, online service access, donations, and a member-protected worship workspace.

---

## Stack technique & choix d'architecture

| Technologie | Rôle dans le projet | Pourquoi ce choix |
| --- | --- | --- |
| **Next.js 16 (App Router + Turbopack)** | Framework full-stack React, rendu hybride et mise en cache (`cacheComponents`) | Performances élevées sur mobile, SEO propre, routes API intégrées et pré-rendu optimisé. |
| **TypeScript** | Typage statique strict (`src/`) | Sécurise les schémas Sanity, les requêtes GROQ et les composants UI avant chaque build. |
| **Tailwind CSS v4** | Direction artistique éditoriale EDPD (`globals.css`) | Design responsive cohérent (mobile-first), rapide à maintenir, sans surcharge CSS. |
| **next-intl (`fr-CA` / `en-CA`)** | Internationalisation complète (`localePrefix: 'as-needed'`) | URLs françaises épurées (`/`, `/nous-visiter`, `/don`) et équivalent anglais sous `/en/...`, avec sélecteur drapeau canadien `FR \| EN`. |
| **Sanity CMS (`/studio`)** | Gestionnaire de contenu embarqué (architecture Sanity Studio v3+ / SDK v6) | Permet aux responsables de modifier photos, horaires, annonces, plans d'adoration et programmes du dimanche en autonomie sans toucher au code. |
| **jsPDF** | Export PDF officiel côté client | Génère instantanément un fichier `PROGRAMME DU [DATE].pdf` fidèle au modèle officiel de l'église sur une page. |
| **GitHub (`edpdrumadmin/edpd-website`)** | Gestion de versions & revue de code | Séparation stricte `dev` (développement / prévisualisation) → `main` (production). |
| **Vercel** | Hébergement, CDN mondial & déploiement continu | Déploiements automatiques sur chaque push, aperçus de branches (Preview URLs) et HTTPS automatique sur `edpd.ca`. |

---

## Architecture des pages & fonctionnalités clés

### 1. Accueil (`/`)
- **`HeroSlider` piloté par Sanity (`homePage.heroSlides`)** : carrousel plein écran responsive (glissement tactile mobile, flèches desktop, respect du `hotspot` photo, support GIF animés + animation Ken Burns), avec bouton principal unique **« Nous visiter ce dimanche »** pointant vers `/nous-visiter#acces-itineraire`.
- **Section « Nos Pasteurs » (`homePage.pastorsSection`)** : mise en page éditoriale portrait + mot de bienvenue et signature pastorale.
- **Aperçu « Nos Services »** : présentation aérée des rendez-vous hebdomadaires :
  - **Culte du dimanche** : horaire principal, mention **École du dimanche**, **Culte des enfants (2 à 13 ans)** et **Stationnement gratuit sur place**.
  - **Service de prière en ligne** : logo **GoTo Meeting**, numéro de réunion (`ID`), code d'accès (`Code`) et numéro d'appel audio (`Tél. :`) avec bouton de copie en 1 clic (`CopyValueButton`).
  - **Service de jeûne** du samedi.
- **Bandeau final d'invitation** : adresse à Drummondville et lien direct vers `/nous-visiter#acces-itineraire`.

### 2. Nos Services (`/nos-services`) & Pied de page (`SiteFooter`)
- Bannière photo pleine largeur (diaporama multi-photos `heroImages`, photo unique ou GIF animé).
- **Culte du dimanche** mis en avant dans un bandeau Indigo royal compact.
- Liste horizontale condensée pour tous les autres services (**En ligne**, **En présentiel**, **À domicile** avec note de confidentialité des foyers hôtes).
- Bloc **GoTo Meeting** (`OnlineAccessBox`) : logo officiel **GoTo Meeting**, `ID`, `Code` et téléphone audio copiables en 1 clic, lien direct pour rejoindre et boutons **App Store** / **Google Play**.
- **Pied de page connecté à Sanity (`siteSettings` + `servicesPage`)** : coordonnées, réseaux sociaux, horaire du dimanche + **stationnement gratuit**, et accès compact **GoTo Meeting** du Service de prière.

### 3. Nous Visiter (`/nous-visiter` & `/nous-visiter#acces-itineraire`)
- Hero photo immersif épuré (sans surcharge de badges).
- Section **`#acces-itineraire`** (`scroll-mt-24` + défilement fluide `scroll-smooth`) : adresse complète, horaire des cultes, **Stationnement gratuit**, **Culte des enfants (2 à 13 ans)**, boutons **Ouvrir dans Maps** et **Partager l'adresse** (`navigator.share` sur mobile / copie presse-papiers sur desktop), à côté de la carte Google Maps interactive.
- Repères pratiques de première visite et section éditoriale **« À quoi s'attendre »**.

### 4. Espace Culte protégé (`/plan-adoration` & `/programme`)
- Regroupé dans le menu déroulant **Culte** / **Worship** de l'en-tête, accompagné d'une icône cadenas discrète tant que le membre n'a pas déverrouillé l'accès.
- **Verrouillage par code membre** :
  - Code configurable dans Sanity Studio (`siteSettings.memberAccessCode`), avec repli sur `process.env.MEMBER_ACCESS_CODE || "EDPD2026"`.
  - Page de déverrouillage bilingue **`/acces-membre`** validant le code via `POST /api/member-auth` (comparaison en temps constant) et posant un cookie `HttpOnly` sécurisé **`edpd_member_access=verified`** valable **60 jours**.
  - Interception automatique dans `src/proxy.ts` (middleware Next.js 16) + en-tête HTTP **`X-Robots-Tag: noindex, nofollow`** sur `/plan-adoration`, `/programme` et `/acces-membre`.
- **`/plan-adoration`** : fiche dominicale mobile-first avec palette dynamique liée à la tenue de l'équipe (`dressCode`), tonalités Adoration/Kompa, équipe de louange, paroles/passages bibliques, partage WhatsApp et archives.
- **`/programme`** : déroulé officiel du culte saisi chaque mercredi dans Sanity (`sundayProgram`), section conditionnelle **Sainte-Cène**, sélecteur des 5 derniers dimanches, impression optimisée et bouton **Télécharger le PDF** (`PROGRAMME DU [DATE].pdf`).

### 5. Faire un don (`/don` & `/don#projet-local`)
- Bouton pilule **Faire un don** / **Give** (compact **`Don`** sur petit mobile) placé directement à côté du sélecteur de langue dans l'en-tête pour un accès en 1 toucher.
- **Ergonomie mobile « above the fold »** : titre compact, verset biblique (2 Corinthiens 9:7), carte prioritaire **Virement Interac** (`edpd.direction@gmail.com`) avec bouton `CopyValueButton` (*« Copié ! »*), mention des **reçus officiels d'impôt** intégrée et accordéon repliable des 3 étapes.
- **Projet d'achat de notre local (`#projet-local`)** : vision, encadré Interac dédié avec copie rapide de l'adresse et du mot-clé **`Projet Local`**, et barre de progression optionnelle pilotée par Sanity.
- **Carte de crédit / Paiement en ligne** : architecture prête à être activée à tout moment dans Sanity (`cardDonationEnabled`, `zeffy` / `stripe` / `tithely` / `custom`).

---

## Installation & développement local

### Prérequis
- **Node.js** `>= 20` (recommandé : `22 LTS`)
- **npm** `>= 10`
- Accès au projet Sanity (pour charger le contenu réel et utiliser `/studio`)

### 1. Cloner le dépôt et installer les dépendances

```bash
git clone https://github.com/edpdrumadmin/edpd-website.git
cd edpd-website
git checkout dev
npm install
```

### 2. Configurer les variables d'environnement

Copiez `.env.example` vers `.env.local` et complétez les valeurs :

```bash
cp .env.example .env.local
```

Variables principales dans `.env.local` :

```env
NEXT_PUBLIC_SANITY_PROJECT_ID=votre_project_id
NEXT_PUBLIC_SANITY_DATASET=production
NEXT_PUBLIC_SANITY_API_VERSION=2026-01-01
NEXT_PUBLIC_SITE_URL=http://localhost:3000

# Optionnel : repli si siteSettings.memberAccessCode est vide dans Sanity (défaut : EDPD2026)
MEMBER_ACCESS_CODE=EDPD2026

# Optionnel si le dataset Sanity est public
SANITY_API_READ_TOKEN=
```

### 3. Lancer le serveur local et vérifier le build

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

## Documentation détaillée (`docs/`)

- **[docs/COLLEGUES_APERCU.md](docs/COLLEGUES_APERCU.md)** — Fiche synthétique destinée aux collègues et responsables (choix techniques, accès `/studio`, APIs et cycle de mise en ligne).
- **[docs/SANITY_ET_APIS.md](docs/SANITY_ET_APIS.md)** — Référence complète des schémas Sanity, règles CORS, routes API (`/api/member-auth`) et middleware (`src/proxy.ts`).
- **[docs/GIT_ET_DEPLOIEMENT.md](docs/GIT_ET_DEPLOIEMENT.md)** — Workflow Git (`dev` → `main`), déploiement continu sur Vercel, variables d'environnement et configuration DNS/SSL pour `edpd.ca`.
