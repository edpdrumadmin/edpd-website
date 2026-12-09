# Référence Sanity CMS, APIs & Protection des routes

Ce guide documente l'ensemble des schémas Sanity CMS du projet `edpd.ca`, les règles de cache/CORS, l'API d'authentification membre et la couche de protection (`src/proxy.ts`).

---

## 1. Schémas Sanity (`src/sanity/schemaTypes/`)

Tous les schémas sont enregistrés dans `src/sanity/schemaTypes/index.ts` et organisés dans `src/sanity/structure.ts`.

### Documents singletons (1 seul document par type)

| Schéma (`_type`) | Fichier | Rôle & champs clés |
| --- | --- | --- |
| **`siteSettings`** | `src/sanity/schemaTypes/siteSettings.ts` | Paramètres globaux : `churchName` (FR/EN), `shortTagline` (FR/EN), `address`, `googleMapsUrl`, `phone`, `email`, `sundaySchedule` (FR/EN), `parkingNote` (FR/EN), `socialLinks` (`facebook`, `youtube`, `instagram`), `announcementBanner` (`enabled`, `text`, `linkLabel`, `linkHref`) et **`memberAccessCode`** (onglet *Accès Membres*). |
| **`homePage`** | `src/sanity/schemaTypes/homePage.ts` | Page d'accueil (`/`) : `heroSlides[]` (`image` avec `hotspot`, `badge`, `title`, `subtitle`, `ctaLabel`, `ctaHref`) et `pastorsSection` (`photo` avec `hotspot`, `eyebrow`, `names`, `title`, `bio`). |
| **`servicesPage`** | `src/sanity/schemaTypes/servicesPage.ts` | Page Nos Services (`/nos-services`) et bloc prière du pied de page : `heroImage`, `heroImages[]` (diaporama animé), `heroTitle`, `heroSubtitle`, `services[]` (`title`, `schedule`, `subSchedule`, `format`: `in_person` / `online` / `home_prayer` / `hybrid`, `locationOrPlatform`, `onlinePlatform`: `gotomeeting` / `zoom` / `meet` / `other`, `meetingUrl`, `meetingId`, `accessCode`, `dialInPhone`, `iosAppUrl`, `androidAppUrl`, `contactInfo`, `description`, `highlight`). |
| **`visitPage`** | `src/sanity/schemaTypes/visitPage.ts` | Page Nous visiter (`/nous-visiter`) : `heroImage` (avec `hotspot`), `title`, `subtitle`, `venueName`, `address`, `accessNote`, `serviceTimes[]` (`day`, `time`, `label`), `googleMapsEmbedUrl`, `expectations[]` (`title`, `description`). |
| **`donationPage`** | `src/sanity/schemaTypes/donationPage.ts` | Page Dons (`/don`) : `title`, `subtitle`, `bibleVerse`, `interacEnabled`, `interacEmail` (défaut `edpd.direction@gmail.com`), `interacInstructions`, `buildingProjectEnabled`, `buildingProjectTitle`, `buildingProjectDescription`, `buildingInteracMemo` (défaut `Projet Local`), `buildingGoalAmount`, `buildingRaisedAmount`, `showBuildingProgress`, `cardDonationEnabled`, `cardDonationProvider` (`zeffy` / `stripe` / `tithely` / `custom`), `cardDonationUrl`, `taxReceiptNote`. |

### Collections (plusieurs documents)

| Schéma (`_type`) | Fichier | Rôle & champs clés |
| --- | --- | --- |
| **`worshipPlan`** | `src/sanity/schemaTypes/worshipPlan.ts` | Plans d'adoration dominicaux (`/plan-adoration`) : `date`, `slug`, `title`, `leader`, `choristers`, `backup`, `adorationKey`, `kompaKey`, `dressCode` (`isFreeChoice`, `colors[]`, `variantNote`), `orderOfService[]` (`songBlock` & `liturgyBlock`). |
| **`song`** | `src/sanity/schemaTypes/song.ts` | Répertoire de chants référencé par `worshipPlan` : `title`, `language` (`FR` / `KR` / `EN`), `hymnBook` (`CEF`, `CEK`, `MJF`, `Libre`, etc.), `hymnNumber`, `defaultKey`, `lyrics`. |
| **`worshipMember`** | `src/sanity/schemaTypes/worshipMember.ts` | Membres de l'équipe de louange (leaders, choristes, backup). |
| **`sundayProgram`** | `src/sanity/schemaTypes/sundayProgram.ts` | Programmes officiels du dimanche (`/programme` + export PDF), tri par défaut `serviceDate desc` : `serviceDate` (requis), `yearTheme`, `subject`, `readingText`, `baseText`, `preacher`, `serviceSchedule[]` (`timeRange`, `role`, `person`, `notes`), `includeCommunion` (défaut `false`), `communionSchedule[]` (visible si `includeCommunion` est coché). |
| **`bibleStudySeries`** & **`bibleStudyLesson`** | `src/sanity/schemaTypes/bibleStudySeries.ts`, `bibleStudyLesson.ts` | Séries et leçons d'études bibliques (`/etudes-bibliques`). |

---

## 2. Requêtes GROQ & stratégie de cache (`src/sanity/lib/`)

Toutes les requêtes publiques (`homePageQueries.ts`, `servicesPageQueries.ts`, `visitPageQueries.ts`, `donationPageQueries.ts`, `siteSettingsQueries.ts`, `sundayProgramQueries.ts`, `queries.ts`) utilisent les primitives Next.js 16 Cache Components :

```ts
'use cache';
cacheLife({ stale: 30, revalidate: 30, expire: 3600 });
cacheTag('<nomDuTag>');
```

- **Sécurité :** `SITE_SETTINGS_QUERY` n'inclut **jamais** `memberAccessCode` afin que le code d'accès ne soit jamais sérialisé dans les props publiques de `layout.tsx`.
- **Lecture fraîche du code membre :** `getConfiguredMemberAccessCode()` dans `src/lib/memberAuth.ts` crée un client serveur `client.withConfig({ useCdn: false })` et interroge uniquement `*[_type == "siteSettings"][0].memberAccessCode`, avec repli automatique sur `process.env.MEMBER_ACCESS_CODE || "EDPD2026"`.

---

## 3. Configuration CORS dans Sanity Manage

Pour que le Studio embarqué (`/studio`) fonctionne correctement en local, sur les aperçus Vercel et en production, ajoutez ces origines dans **Sanity Manage → Project → API → CORS origins** (avec **Allow credentials** activé) :

- `http://localhost:3000`
- `https://edpd.ca`
- `https://www.edpd.ca`
- `https://*.vercel.app` *(optionnel, utile pour tester `/studio` sur les Preview Deployments de la branche `dev`)*

---

## 4. Route API : `/api/member-auth`

Fichier : `src/app/api/member-auth/route.ts`

### `POST /api/member-auth`
Vérifie le code membre saisi sur `/acces-membre` et pose le cookie de session de 60 jours.

- **Requête (JSON) :**
  ```json
  { "code": "EDPD2026" }
  ```
- **Traitement :**
  1. Normalise la saisie (`.trim().toUpperCase()`).
  2. Récupère le code attendu côté serveur (`getConfiguredMemberAccessCode()`, sans CDN).
  3. Compare les empreintes SHA-256 en temps constant (`crypto.timingSafeEqual`).
- **Réponses :**
  - `200 OK` `{ "ok": true }` + `Set-Cookie: edpd_member_access=verified; HttpOnly; SameSite=Lax; Path=/; Max-Age=5184000` (`Secure` activé en production).
  - `400 Bad Request` `{ "ok": false, "error": "empty_code" | "invalid_request" }`
  - `401 Unauthorized` `{ "ok": false, "error": "invalid_code" }`

### `DELETE /api/member-auth`
Supprime immédiatement le cookie d'accès membre (`Max-Age=0`).

- **Réponse :** `200 OK` `{ "ok": true }`

---

## 5. Middleware / Proxy de routage et sécurité (`src/proxy.ts`)

> **Note Next.js 16 :** Dans Next.js 16, le fichier middleware conventionnel est `src/proxy.ts` (remplaçant `src/middleware.ts`). Il est exécuté avant chaque requête correspondant au `matcher`.

### Comportement de `src/proxy.ts`
1. **Exclusions du `matcher` :** `/api`, `/studio`, `/_next`, `/_vercel` et tous les fichiers statiques (`*.*`) ne sont pas interceptés.
2. **Routes protégées :** `/plan-adoration` et `/programme` (ainsi que leurs sous-routes et variantes avec préfixe `/fr`, `/en`, `/fr-CA`, `/en-CA`).
   - Vérifie `request.cookies.get('edpd_member_access')?.value === 'verified'`.
   - Si absent ou invalide : redirige vers `/acces-membre?redirect=<chemin_demande>` (ou `/en/acces-membre?redirect=...` pour l'anglais) avec l'en-tête `X-Robots-Tag: noindex, nofollow`.
3. **Routage bilingue `next-intl` :** Délègue ensuite la requête à `createMiddleware(routing)` (`locales: ['fr', 'en']`, `defaultLocale: 'fr'`, `localePrefix: 'as-needed'`).
4. **Non-indexation :** Ajoute systématiquement l'en-tête HTTP `X-Robots-Tag: noindex, nofollow` sur `/plan-adoration`, `/programme` et `/acces-membre`.
5. **Indicateur visuel dans l'en-tête (`src/app/[locale]/layout.tsx` & `SiteHeader.tsx`) :** Un Server Component asynchrone enveloppé dans `<Suspense>` lit le cookie côté serveur via `cookies()` et passe `isMemberVerified` à `SiteHeader`, affichant une discrète icône cadenas à côté du menu **Culte** uniquement tant que l'accès n'est pas déverrouillé.
