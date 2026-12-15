# Architecture Système — EDPD (`edpd.ca`)

Document de référence de l'architecture **orientée services (SOA / modulaire)** de la plateforme **Église de Dieu de la Prophétie de Drummondville (`edpd.ca`)**, établi sur la branche `dev` en préparation de la console opérationnelle **`/admin`**.

---

## 1. Vision d'ensemble

`edpd.ca` n'est pas un simple site vitrine : c'est un **système ecclésial complet** articulé autour de trois expériences complémentaires reposant sur une même base Next.js 16 (App Router) et une couche de persistance unifiée Sanity CMS v3 :

1. **Portail Institutionnel Public (`FR | EN`)** : accueil éditorial, présentation de l'église (*Notre Foi & Principes*, *Cadres & Direction*, *Affiliation*), horaires des services, accès GoToMeeting, page visiteur (`480, rue Lessard, Saint-Nicéphore, QC J2A 2C9`), dons (Interac + campagne PayPal), demandes d'information/prière et recueil public des **Chants du dimanche** (`/chants`).
2. **Portail Membre Protégé** : espace **Culte** verrouillé par code membre (`edpd_member_access`, cookie `HttpOnly` de 60 jours) donnant accès au **Plan d'adoration** (`/plan-adoration` : équipe, tonalités, tenue dynamique, paroles/passages) et au **Programme officiel du dimanche** (`/programme` + export PDF fidèle).
3. **Console Opérationnelle `/admin` (RBAC)** : interface métier unifiée (unifiant et étendant le pilotage actuel `/direct`) permettant aux responsables d'opérer en toute autonomie — sans exposer l'ensemble de Sanity Studio — selon un contrôle d'accès par rôle (**`live_operator`**, **`worship_leader`**, **`admin`**), avec préparation d'une authentification **Google / Gmail SSO**.

---

## 2. Architecture globale en 4 couches (Mermaid)

```mermaid
flowchart TB
  subgraph L1["1. Couche Présentation (Next.js 16 App Router · PPR & cacheComponents)"]
    PUB["Portail Public FR | EN\n/, /nos-services, /nous-visiter,\n/notre-eglise/*, /chants, /don, /nous-contacter"]
    MEM["Espace Culte Protégé (noindex)\n/plan-adoration, /programme, /acces-membre"]
    ADM["Console Opérationnelle & Studio (noindex)\n/admin (RBAC actif), /direct (actif), /studio"]
  end

  subgraph L2["2. Couche Sécurité & IAM"]
    MW["Middleware Next.js (src/proxy.ts)\nRoutage i18n fr/en · Garde /plan-adoration & /programme · X-Robots-Tag"]
    CMEM["Cookie Membre (HttpOnly · 60 j)\nedpd_member_access via /api/member-auth"]
    CRBAC["Session Admin RBAC signée (HttpOnly · 14 j)\nedpd_admin_session via /api/admin/auth\nRôles : live_operator | worship_leader | admin"]
    SSO["Préparation Google / Gmail SSO\nOAuth 2.0 / Auth.js (liste blanche emails par rôle)"]
  end

  subgraph L3["3. Couche des 5 Services Métier (API Routes & Modules src/lib)"]
    S1["1. Service Diffusion & Direct\n/api/live-control · src/lib/liveService.ts\nHoraire auto America/Toronto + override + arrêt auto"]
    S2["2. Service Louange & Répertoire\ngetWorshipPlan · getPublicChants · outfitColors.ts\nTonalités, tenue, paroles & navigation par section"]
    S3["3. Service Liturgie & Programme\ngetSundayProgram · Export PDF jsPDF\nDéroulé hebdomadaire & Sainte-Cène"]
    S4["4. Service Relation Membres & Dons\n/api/contact · /api/affiliation · Resend\nInfos, prières confidentielles, affiliation & dons"]
    S5["5. Service Identité & Gouvernance\ngetSiteSettings · getHomePage · getChurchDoctrine\nVitrine, doctrine officielle, cadres & paramètres"]
  end

  subgraph L4["4. Couche Persistance Sanity CMS v3 (Dataset production · GROQ)"]
    SING["Singletons (7)\nsiteSettings · homePage · servicesPage · visitPage\ndonationPage · churchDoctrinePage · churchLeadershipPage"]
    COLL["Collections (10)\nworshipPlan · sundayProgram · song · worshipMember\nbibleStudySeries · bibleStudyLesson · infoRequest\nprayerRequest · affiliationSubmission · contactRequest"]
  end

  PUB --> MW
  MEM --> MW
  ADM --> MW

  MW --> CMEM
  MW --> CRBAC
  SSO -.-> CRBAC

  PUB --> S1
  PUB --> S2
  PUB --> S4
  PUB --> S5

  CMEM --> S2
  CMEM --> S3

  CRBAC --> S1
  CRBAC --> S2
  CRBAC --> S3
  CRBAC --> S4
  CRBAC --> S5

  S1 --> SING
  S2 --> COLL
  S3 --> COLL
  S4 --> SING
  S4 --> COLL
  S5 --> SING
```

---

## 3. Flux de publication temps réel depuis `/admin` (Mermaid)

Le diagramme ci-dessous décrit le cycle complet lorsqu'un responsable authentifié effectue une action opérationnelle (ex. activation du direct, publication d'un plan d'adoration ou mise à jour du programme du dimanche) :

```mermaid
sequenceDiagram
  autonumber
  actor OP as Responsable (/admin ou /direct)
  participant UI as Interface Console (/admin)
  participant API as Route API Next.js (/api/admin/* ou /api/live-control)
  participant IAM as Contrôle IAM / RBAC
  participant SANITY as Sanity CMS API (useCdn: false)
  participant CACHE as Cache Next.js 16 (revalidateTag + revalidatePath)
  participant VIS as Membres & Visiteurs (edpd.ca)

  OP->>UI: Action métier (ex. Lancer Direct / Publier Plan)
  UI->>API: POST JSON + Cookie HttpOnly de session
  API->>IAM: Vérifier session (RBAC / futur Google SSO) et rôle autorisé
  alt Non authentifié ou rôle insuffisant
    IAM-->>API: 401 Unauthorized / 403 Forbidden
    API-->>UI: Erreur claire sans écriture
  else Rôle validé (live_operator / worship_leader / admin)
    IAM-->>API: Session & privilèges confirmés
    API->>SANITY: Mutation patch/create via SANITY_API_WRITE_TOKEN
    SANITY-->>API: Document mis à jour (_id, _updatedAt)
    API->>CACHE: revalidateTag('...', { expire: 0 }) + revalidatePath('/', 'layout')
    CACHE-->>API: Cache invalidé globalement
    API-->>UI: 200 OK + état consolidé
    VIS->>CACHE: Navigation / rafraîchissement (ou polling 30 s du bandeau Direct)
    CACHE-->>VIS: Contenu à jour quasi temps réel
  end
```

---

## 4. Matrice des 5 Services Métier

| # | Service Métier | Routes UI (FR / EN) | Routes API & Modules clés | Schémas Sanity (Singletons & Collections) | Privilèges RBAC requis (`/admin`) |
| --- | --- | --- | --- | --- | --- |
| **1** | **Diffusion & Direct** | Bandeau global (`layout.tsx`), `/admin` (Onglet 1), `/direct` (interne), `/nos-services` | `GET/POST/DELETE /api/live-control`, `GET/POST/DELETE /api/admin/auth`, `src/lib/liveService.ts`, `src/lib/adminAuth.ts`, `src/components/home/LiveServiceBanner.tsx` | `siteSettings` (`staffAccessCodes[]`, `liveAdminCode`, `liveService.presets[]`, `autoScheduleEnabled`, `manualOverride`, `manualExpiresAt`), `servicesPage` | `live_operator`, `worship_leader`, `admin` |
| **2** | **Louange & Répertoire** | `/plan-adoration` (protégé), `/chants` (public `noindex`) | `src/sanity/lib/queries.ts`, `src/sanity/lib/chantsQueries.ts`, `src/lib/outfitColors.ts`, `src/components/worship/*`, `src/components/chants/*` *(futur `/api/admin/worship`)* | `worshipPlan`, `song`, `worshipMember` | `worship_leader`, `admin` |
| **3** | **Liturgie & Programme** | `/programme` (protégé, export PDF), `/etudes-bibliques`, `/etudes-bibliques/[slug]` | `src/sanity/lib/programQueries.ts`, `src/components/program/*` (jsPDF) *(futur `/api/admin/program`)* | `sundayProgram`, `bibleStudySeries`, `bibleStudyLesson` | `worship_leader`, `admin` |
| **4** | **Relation Membres & Dons** | `/nous-contacter`, `/notre-eglise/affiliation`, `/don`, `/don#projet-local`, `/acces-membre` | `POST /api/contact`, `POST /api/affiliation`, `POST/DELETE /api/member-auth`, `src/lib/memberAuth.ts`, Resend (notifications) | `infoRequest`, `prayerRequest`, `affiliationSubmission`, `contactRequest` *(archive)*, `donationPage`, `siteSettings` (`memberAccessCode`) | `admin` *(consultation pastorale confidentielle & suivi)* |
| **5** | **Identité & Gouvernance** | `/`, `/nous-visiter`, `/notre-eglise/foi-et-principes`, `/notre-eglise/cadres`, `/studio` | `src/sanity/lib/siteSettingsQueries.ts`, `homePageQueries.ts`, `visitPageQueries.ts`, `churchPagesQueries.ts` | `siteSettings`, `homePage`, `visitPage`, `churchDoctrinePage`, `churchLeadershipPage` | `admin` |

### Inventaire complet des schémas Sanity CMS v3

- **Singletons (7)** :
  1. `siteSettings` — Identité, coordonnées, horaire d'accueil (`sundayServiceTime`), réseaux sociaux, bandeau d'annonce, `memberAccessCode`, `liveAdminCode`, `liveService` (plages horaires `presets[]`, état manuel & GoToMeeting).
  2. `homePage` — Diapositives `heroSlides[]` (images PC/mobile, visibilité responsive, CTA personnalisé).
  3. `servicesPage` — Bannière multi-photos/GIF et liste des services (`in_person`, `online`, `home_prayer`, `hybrid`, infos GoToMeeting/Zoom).
  4. `visitPage` — Photo intérieure, coordonnées, carte Google Maps et repères de première visite.
  5. `donationPage` — Virement Interac, reçus officiels, campagne PayPal **Projet d'achat du local** et carte de crédit optionnelle.
  6. `churchDoctrinePage` — Texte officiel intégral *Notre Foi & Principes*.
  7. `churchLeadershipPage` — Équipe pastorale et responsables de départements.
- **Collections (10)** :
  1. `worshipPlan` — Plans d'adoration dominicaux (équipe, tonalités, tenue, ordre du culte).
  2. `sundayProgram` — Programmes officiels du dimanche (horaire + Sainte-Cène + export PDF).
  3. `song` — Répertoire de chants (recueil, numéro, langue, tonalité par défaut, paroles).
  4. `worshipMember` — Membres de l'équipe de louange.
  5. `bibleStudySeries` — Séries d'études bibliques.
  6. `bibleStudyLesson` — Leçons d'études bibliques (Portable Text, vidéo, PDF).
  7. `infoRequest` — Demandes d'information issues de `/nous-contacter`.
  8. `prayerRequest` — Demandes de prière (avec indicateur `isConfidential` équipe pastorale uniquement).
  9. `affiliationSubmission` — Formulaires officiels d'affiliation (*Actes 5:14*).
  10. `contactRequest` — Archives historiques des anciens messages (conservées pour compatibilité).

---

## 5. Modèle Sécurité, IAM & RBAC (`/admin`)

### Séparation des périmètres d'authentification

| Périmètre | Mécanisme actuel | Évolution cible (`/admin`) | Cookie / Session |
| --- | --- | --- | --- |
| **Membres (Espace Culte)** | Code partagé `siteSettings.memberAccessCode` (repli `MEMBER_ACCESS_CODE`) via `POST /api/member-auth` | Inchangé (accès rapide sans compte pour les membres) | `edpd_member_access` (`HttpOnly`, `SameSite=Lax`, 60 jours) |
| **Pilotage Direct (`/direct`)** | Code dédié `siteSettings.liveAdminCode` (repli `LIVE_ADMIN_CODE`) via `POST /api/live-control` | Intégré comme module du Dashboard `/admin` pour `live_operator` et `admin` | `edpd_live_admin` (`HttpOnly`, `SameSite=Lax`, 30 jours) |
| **Console `/admin` (RBAC)** | **Étape 1 active** : `siteSettings.staffAccessCodes[]` (et repli `liveAdminCode` en `admin`) via `POST /api/admin/auth` + `src/lib/adminAuth.ts` | Ajout de **Google / Gmail SSO** (`authMethod: 'google_sso'`) en parallèle des codes | `edpd_admin_session` (HMAC-SHA256, `HttpOnly`, `SameSite=Lax`, 14 jours) |

### Matrice des 3 rôles RBAC cibles

| Rôle | Responsabilité ecclésiale | Diffusion & Direct | Louange & Répertoire | Liturgie & Programme | Contacts, Prières & Affiliation | Paramètres globaux & Rôles |
| --- | --- | :---: | :---: | :---: | :---: | :---: |
| **`live_operator`** | Régie / technique / lancement des réunions en ligne | Lecture + Écriture | — | — | — | — |
| **`worship_leader`** | Responsable louange / secrétariat du culte | Lecture + Écriture | Lecture + Écriture | Lecture | — | — |
| **`admin`** | Pasteurs / direction / administration | Lecture + Écriture | Lecture + Écriture | Lecture + Écriture | Lecture + Suivi | Lecture + Écriture |

### Sécurité & confidentialité transverses

- **Comparaison en temps constant (`timingSafeEqual` + SHA-256)** sur les vérifications de codes côté serveur (`/api/member-auth`, `/api/live-control`).
- **Protection contre l'indexation** : en-tête HTTP `X-Robots-Tag: noindex, nofollow` (via `src/proxy.ts` et `generateMetadata`) sur `/plan-adoration`, `/programme`, `/acces-membre`, `/chants`, `/direct` et futur `/admin`.
- **Anti-spam** : champ honeypot silencieux (`website`) sur `/api/contact` et `/api/affiliation`.
- **Écriture serveur uniquement** : `SANITY_API_WRITE_TOKEN` n'est jamais préfixé `NEXT_PUBLIC_` et reste exclusivement utilisé dans les Route Handlers serveur.

---

## 6. Conventions & garde-fous techniques

1. **Direction artistique éditoriale classique** :
   - Typographie serif affirmée (`Playfair Display`) pour les titres, sans-serif nette (`Geist`) pour les interfaces, filets fins `1px` (`border-stone-200`), angles nets (`rounded-sm`).
   - **Zéro pastille pilule (`rounded-full`)** utilisée comme badge/étiquette ; métadonnées en petites capitales espacées (`text-[11px] uppercase tracking-[0.2em]`).
   - Configuration bilingue **strictement `FR | EN`** (`src/i18n/routing.ts`, `localePrefix: 'as-needed'`) avec sélecteur typographique sans drapeau (`FR ⌄` / `EN ⌄`).
   - Hiérarchie `z-index` normée : `SiteHeader` (`z-50`) > barre de rappel compacte opaque `LiveServiceBanner` (`z-40`, `bg-[#0B1120]`) > `HeroSlider` (plafonné à `z-20`).
   - Liens téléphoniques `tel:` strictement standards (`tel:+18882991889`, sans `,,` ni `#` pour compatibilité Android/Samsung/iOS), avec code d'accès affiché et copiable séparément.
2. **Fuseau horaire canonique `America/Toronto`** :
   - Toute logique temporelle du Service en Direct (`src/lib/liveService.ts`) calcule le jour, l'heure courante et l'heure d'arrêt `endTime` dans le fuseau **`America/Toronto`** avec gestion automatique des changements d'heure (HNE / HAE) sans dépendance externe.
3. **Isolation de `src/lib/outfitColors.ts` et des tonalités** :
   - `src/lib/outfitColors.ts` reste un module pur, autonome et isolé gérant la palette déterministe des tenues d'équipe et le calcul de contraste (`getContrastTextColor`). Toute évolution de `/admin` ou du reste du site doit préserver strictement ce module et la logique des tonalités du Plan d'adoration.
4. **Règles Next.js 16 (`cacheComponents: true`)** :
   - Le middleware Next.js 16 réside dans `src/proxy.ts`.
   - Toute requête dynamique ou temps réel (`getLiveServiceSnapshot` avec `cacheLife('seconds')` + `connection()`, ou lecture de `cookies()` / `searchParams`) doit être isolée dans une frontière `<Suspense>` afin de préserver le pré-rendu PPR sur l'ensemble des routes.
   - Ne jamais utiliser `export const revalidate` ni `export const dynamic` sur les pages lorsque `cacheComponents: true` est actif ; privilégier `'use cache'`, `cacheLife`, `cacheTag` et `revalidateTag(..., { expire: 0 })` + `revalidatePath`.
