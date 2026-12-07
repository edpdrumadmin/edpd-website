# EDPD — Document 2 : Architecture Technique

**Plateforme Web Officielle — Église de Dieu de la Prophétie de Drummondville (`edpd.ca`)**

* **Projet :** Plateforme Web Officielle — Église de Dieu de la Prophétie de Drummondville (EDPD)
* **Version :** 1.0 *(Document complet validé)*
* **Date :** 7 décembre 2026
* **Référence :** Complément technique du Document 1 *(Analyse & Gestion de Projet v1.0)*
* **Compte maître :** `edpdrumadmin@gmail.com`

---

## Sommaire du document

1. Vue d'ensemble & Choix de la Stack Technique
2. Structure du Dépôt Git & Organisation du Code
3. Modélisation des Données — Schémas Sanity CMS
4. Architecture Bilingue (`fr-CA` / `en-CA`), Routage & Revalidation
5. Hébergement, CI/CD, DNS Namecheap (`edpd.ca`) & Courriels
6. Sécurité, Contrôle d'accès (RBAC) & Préparation V2

---

## 1. Vue d'ensemble & Choix de la Stack Technique

### 1.1. Principes directeurs de l'architecture
L'architecture technique de la plateforme `edpd.ca` repose sur une séparation nette entre le contenu éditorial (géré dans Sanity CMS) et l'application web publique (rendue avec Next.js), afin de garantir :
* Des temps de chargement quasi instantanés sur mobile (essentiel le dimanche matin pour les musiciens, chantres et visiteurs).
* Une mise à jour du contenu sans redéploiement de code dès qu'un responsable publie un Plan d'adoration, une Étude biblique ou une galerie photo d'activité.
* Un coût d'exploitation nul sur les services cloud grâce aux offres gratuites pérennes.

### 1.2. Stack technique retenue

| Couche | Technologie / Service | Justification technique |
| :--- | :--- | :--- |
| **Framework Frontend & Backend** | **Next.js (App Router)** + **TypeScript** | Rendu hybride (SSG/ISR) ultra-rapide, routage bilingue natif (`/fr` et `/en`), routes API intégrées pour les formulaires et webhooks. |
| **Styles & Interface UI** | **Tailwind CSS** + composants accessibles *(shadcn/ui)* | Design *Mobile-First* sur mesure, léger, cohérent et facile à maintenir. |
| **CMS Headless** | **Sanity CMS v3** + **Sanity Studio embarqué (`/studio`)** | Gestion structurée des Plans d'adoration, du Répertoire de chants, des Études bibliques et des Activités & Galeries, accessible directement depuis `edpd.ca/studio` sans serveur séparé. |
| **Langage de requête CMS** | **GROQ** *(client `next-sanity`)* | Requêtes précises et typées pour récupérer uniquement les champs nécessaires par page ou par langue. |
| **Hébergement & CDN** | **Vercel** *(compte `edpdrumadmin@gmail.com`)* | Déploiement automatique à chaque `push` sur GitHub, certificat SSL/HTTPS gratuit, cache Edge mondial et revalidation à la demande. |
| **Dépôt de code & CI/CD** | **GitHub** *(dépôt existant nettoyé)* | Gestion de version propre avec archivage du template initial sur une branche dédiée (`archive/template-initial`). |
| **DNS & Domaine** | **Namecheap** (`edpd.ca`) | Gestion des enregistrements DNS (`A`, `CNAME`, `TXT`/`MX`) et redirections courriel vers `edpdrumadmin@gmail.com`. |
| **Envoi de courriels (formulaires)** | **Resend** *(offre gratuite)* | Acheminement fiable des requêtes de prière et messages de contact vers `edpdrumadmin@gmail.com`. |

### 1.3. Stratégie de gestion des médias et galeries photos (Activités)
Afin d'accueillir les albums photos des activités spirituelles et socio-culturelles de l'église tout en restant durablement dans le quota gratuit de Sanity (5 Go de stockage d'assets) :
* **Compression et redimensionnement automatiques à l'upload :** Les photos téléversées dans Sanity Studio sont redimensionnées côté client avant envoi (largeur maximale `1920 px`, compression WebP/JPEG optimisée autour de `300–400 Ko` par photo), permettant de stocker plus de 12 000 photos dans l'offre gratuite sans perte de qualité visible sur écran.
* **Diffusion optimisée via CDN Sanity :** Utilisation du pipeline d'images Sanity (`next/image` + `@sanity/image-url`) avec recadrage intelligent (*Hotspot*) et conversion automatique en AVIF/WebP selon l'appareil du visiteur.
* **Option d'évolution hybride (Cloudflare R2) :** En cas de volume exceptionnel d'archives photos haute définition à moyen terme, l'architecture permet de raccorder un stockage objet externe (Cloudflare R2, 10 Go gratuits sans frais de bande passante) tout en conservant la gestion éditoriale dans Sanity.

### 1.4. Schéma de flux global

```text
Responsables (Louange / Enseignement / Communication)
  -> Connexion sécurisée sur edpd.ca/studio
  -> Sanity Studio & Content Lake (compression auto des médias)
  -> Webhook Sanity -> API Revalidation Next.js (/api/revalidate)
  -> Application Next.js hébergée sur Vercel (synchronisée avec GitHub branche main)
  -> Diffusion HTTPS / CDN Edge vers les visiteurs et membres sur edpd.ca
```

---

## 2. Structure du Dépôt Git & Organisation du Code

### 2.1. Reprise et nettoyage du dépôt Git existant
Plutôt que de créer un deuxième dépôt et de perdre l'historique ou les configurations déjà liées au compte GitHub :
1. **Sauvegarde de l'ébauche :** Le travail initial du collègue est figé sur une branche dédiée `archive/template-initial`.
2. **Réinitialisation propre sur `main` :** La branche principale `main` est nettoyée et initialisée avec une base neuve **Next.js (App Router) + TypeScript + Tailwind CSS + Sanity Studio v3**.
3. **Documentation versionnée dans le dépôt :** Un dossier `/docs` à la racine accueille la copie Markdown des deux documents de référence (`01-analyse-gestion-projet.md` et `02-architecture-technique.md`) pour garder la documentation au plus près du code.

### 2.2. Arborescence cible du projet

```text
edpd-website/
├── docs/                           # Documentation officielle (Gestion de projet & Architecture)
├── public/                         # Assets statiques (logo EDPD, favicon, manifest)
├── src/
│   ├── app/
│   │   ├── [locale]/               # Routes publiques bilingues (fr-CA par défaut, en-CA)
│   │   │   ├── page.tsx            # Accueil dynamique
│   │   │   ├── plan-adoration/     # Module 1 : Plan d'adoration du dimanche + archives
│   │   │   ├── etudes-bibliques/   # Module 2 : Séries et leçons d'études bibliques
│   │   │   ├── cultes/             # Rediffusions et directs YouTube
│   │   │   ├── activites/          # Événements et galeries photos
│   │   │   ├── nouveau-ici/        # Guide première visite
│   │   │   ├── a-propos/           # Vision, équipe et affiliation COGOP Canada
│   │   │   └── contact/            # Requêtes de prière & contact
│   │   ├── studio/[[...tool]]/     # Sanity Studio v3 embarqué (edpd.ca/studio)
│   │   └── api/
│   │       ├── revalidate/         # Webhook Sanity -> rafraîchissement instantané du cache
│   │       └── contact/            # Envoi sécurisé des formulaires (Resend)
│   ├── components/
│   │   ├── ui/                     # Composants réutilisables (boutons, cartes, modales)
│   │   ├── worship/                # Timeline du culte, badges tonalités, références C.E
│   │   ├── bible-study/            # Lecteur d'étude, navigation entre leçons, filtres
│   │   └── layout/                 # En-tête, sélecteur FR/EN, pied de page
│   ├── sanity/
│   │   ├── schemaTypes/            # Modèles de données (Plan d'adoration, Chants, Études, etc.)
│   │   ├── lib/                    # Client Sanity, requêtes GROQ, helper images
│   │   └── structure.ts            # Organisation personnalisée du menu Sanity Studio
│   └── i18n/                       # Dictionnaires d'interface fr-CA.json et en-CA.json
├── sanity.config.ts                # Configuration globale de Sanity Studio
├── next.config.ts                  # Configuration Next.js, images CDN Sanity & redirections
└── package.json
```

### 2.3. Stratégie de branches et workflow Git

| Branche | Rôle | Comportement CI/CD (Vercel) |
| :--- | :--- | :--- |
| **`main`** | Branche de production | Déploiement automatique sur `https://edpd.ca`. Protégée contre les envois directs non testés. |
| **`feat/*`** *(ex. `feat/plan-adoration`)* | Développement par module | Création automatique d'une URL de prévisualisation (*Preview*) par Vercel pour tester sur téléphone avant mise en ligne. |
| **`archive/template-initial`** | Archive de l'ébauche initiale | Conservée en lecture seule à titre de référence historique. |

---

## 3. Modélisation des Données — Schémas Sanity CMS

### 3.1. Domaine Louange & Culte (Module prioritaire #1)

#### A. `song` — Répertoire centralisé de chants
Permet d'enregistrer chaque cantique une seule fois et de le réutiliser chaque dimanche sans ressaisie :

| Champ | Type Sanity | Rôle & Détails |
| :--- | :--- | :--- |
| `title` | `string` *(requis)* | Titre principal du chant (dans sa langue d'origine). |
| `language` | `string` *(liste)* | `FR` (Français), `KR` (Créole haïtien), `EN` (Anglais). |
| `hymnBook` | `string` | Recueil d'origine *(ex. `C.E` pour Chants d'Espérance, `Libre` / Chorale)*. |
| `hymnNumber` | `string` | Numéro dans le recueil *(ex. `305`, `89`, `12` -> affichage auto `305 Fr. C.E` ou `89 Kr. C.E`)*. |
| `defaultKey` | `string` | Tonalité habituelle à l'église *(ex. `C`, `D`, `E`, `F`, `G`, `A`, `Bb`)*. |
| `lyrics` | `text` *(optionnel)* | Paroles complètes ou couplets clés pour affichage mobile éventuel. |

#### B. `worshipPlan` — Plan d'adoration & Déroulement du culte
Reproduit la structure exacte de la feuille dominicale avec une timeline chronologique flexible :

| Champ | Type Sanity | Rôle & Détails |
| :--- | :--- | :--- |
| `date` | `date` *(requis)* | Date du dimanche *(génère automatiquement le slug URL, ex. `2026-12-06`)*. |
| `title` | `string` | Intitulé affiché *(ex. `Plan d'adoration — 06 Décembre 2026`)*. |
| `leader` | `string` *(requis)* | Conducteur / Leader de louange *(ex. `Fr Gerbi`)*. |
| `choristers` | `array` de `string` | Liste des choristes désignés. |
| `backup` | `array` de `string` | Liste des voix de soutien (*Backup*). |
| `adorationKey` | `string` | Tonalité globale **Adoration** *(ex. `E`)*. |
| `kompaKey` | `string` | Tonalité globale **Kompa** *(ex. `C`)*. |
| `orderOfService` | `array` *(polymorphe)* | Timeline chronologique du culte permettant d'alterner librement blocs de chants et blocs liturgiques. |

Types de blocs dans `orderOfService[]` :
1. **Bloc de chants (`songBlock`) :**
   * `momentLabel` : ex. `01 - Adoration`, `02 - Adoration`, `03 - Louange (Offrande)`, `04 - Sainte-Cène`.
   * `blockKey` : tonalité spécifique du bloc si différente de la tonalité globale *(ex. `E`)*.
   * `songs[]` : références vers le schéma `song`, avec possibilité d'ajouter un chant à la volée ou de préciser une tonalité ponctuelle.
2. **Bloc liturgique (`liturgyBlock`) :**
   * `type` : `Prière d'invocation`, `Lecture biblique`, `Message / Prédication`, ou `Annonces / Moment spécial`.
   * `person` : nom de l'intervenant *(ex. `Diacre Raphaël EXTENT`, `Sr Widnie AMERICAIN`, `Pasteur Niber GOIN`)*.
   * `scriptureReference` : passage précis si lecture ou prédication *(ex. `Deutéronome 8 : 10-20`, `1 Cor 11 : 17-34`)*.

#### C. `sermonVideo` — Cultes & Rediffusions YouTube
* **Champs principaux :** `title` *(bilingue `fr` / `en`)*, `date`, `preacher` *(prédicateur)*, `scriptureReference`, `youtubeUrl` *(extraction automatique de l'ID vidéo et de la miniature)* et `summary` *(optionnel)*.

### 3.2. Domaine Enseignement — Études bibliques (Module #2)

#### A. `bibleStudySeries` — Séries & Parcours bibliques
* **Champs principaux :** `title` *(bilingue `fr` / `en`)*, `slug`, `description` *(bilingue)*, `coverImage` *(avec Hotspot)*, `status` (`En cours` ou `Terminée`).

#### B. `bibleStudyLesson` — Leçons d'étude biblique (Modes Express, Structuré & Parcours)
* **Champs principaux :** `title` *(bilingue `fr` / `en`)*, `slug`, `date`, `teacher` *(enseignant)*, `series` *(référence optionnelle vers `bibleStudySeries`)*, `lessonNumber` *(ordre dans la série)*, `mainScriptures` *(array de références bibliques mises en avant)*, `summary` *(résumé court obligatoire même en Mode Express)*, `body` *(Portable Text structuré bilingue pour le Mode Structuré)*, `reflectionQuestions` *(liste de questions de discussion/application)* et `attachments` (`pdfHandout` téléchargeable et `videoUrl` YouTube/Facebook Live optionnel).

### 3.3. Domaine Vitrine, Activités & Configuration globale

| Schéma | Type | Rôle & Champs principaux |
| :--- | :--- | :--- |
| **`activityAlbum`** | `document` | **Activités spirituelles & socio-culturelles :** `title` (FR/EN), `date`, `category` (`Spirituel`, `Socio-culturel`, `Jeunesse`, `Communautaire`), `description` (FR/EN), `coverImage`, et `gallery[]` (upload multiple avec compression auto). |
| **`pageContent`** | `document` | **Pages institutionnelles (`accueil`, `nouveau-ici`, `a-propos`) :** sections modulaires bilingues (`fr-CA` / `en-CA`), équipe dirigeante et confession de foi. |
| **`siteSettings`** | `singleton` | **Paramètres globaux :** horaires des cultes, adresse Google Maps à Drummondville, liens YouTube/Facebook, courriel de réception et bandeau d'annonce active. |

---

## 4. Architecture Bilingue (`fr-CA` / `en-CA`), Routage & Revalidation

### 4.1. Gestion des langues (`fr-CA` par défaut, `en-CA` secondaire)
* **Bibliothèque d'internationalisation :** `next-intl` couplé au segment dynamique `src/app/[locale]/` (`locales: ['fr', 'en']`, `defaultLocale: 'fr'`).
* **Structure des URL :**
  * **Français canadien (`fr-CA`, langue par défaut) :** Accessible directement à la racine sans préfixe obligatoire (`edpd.ca/`, `edpd.ca/plan-adoration`, `edpd.ca/etudes-bibliques`, `edpd.ca/activites`), avec balise `<html lang="fr-CA">`.
  * **Anglais canadien (`en-CA`) :** Accessible sous le préfixe `/en` (`edpd.ca/en`, `edpd.ca/en/plan-adoration`, etc.), avec balise `<html lang="en-CA">` et lien `hreflang` pour le référencement.
  * **Exception technique :** La route `/studio` (`edpd.ca/studio`) et les routes `/api/*` sont exclues du middleware linguistique afin que Sanity Studio reste toujours accessible à une adresse fixe.

### 4.2. Stratégie de repli (*Fallback*) du contenu Sanity
Pour éviter qu'une page ou une étude biblique n'apparaisse vide en anglais si le responsable n'a publié que la version française :
1. Les textes fixes de l'interface (menus, boutons, libellés du Plan d'adoration, formulaires) sont intégralement traduits dans `fr-CA.json` et `en-CA.json`.
2. Dans les requêtes GROQ, chaque champ éditorial bilingue utilise une expression de repli automatique (`coalesce(title[$locale], title.fr)`) : si la version anglaise est absente, le contenu français s'affiche proprement avec un discret indicateur *« Disponible en français »*.
3. Les chants du répertoire (`song`) conservent toujours leur titre et leurs paroles dans leur langue d'origine (`FR`, `KR` ou `EN`).

### 4.3. Stratégie de rendu et revalidation à la demande (ISR + Webhook)
Pour combiner rapidité d'affichage sur téléphone le dimanche matin et fraîcheur immédiate des données :
* **Rendu statique avec cache intelligent (ISR / *Tag-based Revalidation*) :** Les pages sont pré-générées et servies depuis le CDN Edge de Vercel en quelques millisecondes, en associant des étiquettes de cache par type de document (`worshipPlan`, `bibleStudy`, `activityAlbum`, `siteSettings`).
* **Mise à jour instantanée via Webhook Sanity :**
  1. Dès qu'un responsable clique sur **Publier** dans `edpd.ca/studio`, Sanity envoie une requête sécurisée (`POST`) vers `/api/revalidate` signée par un secret partagé (`SANITY_REVALIDATE_SECRET`).
  2. La route API vérifie la signature et invalide uniquement le cache concerné (`revalidateTag(...)`).
  3. Le nouveau **Plan d'adoration** ou la nouvelle **Étude biblique** est visible en ligne en moins de **2 secondes**, sans aucun redéploiement de code.

---

## 5. Hébergement, CI/CD, DNS Namecheap (`edpd.ca`) & Courriels

### 5.1. Hébergement & Déploiement continu (CI/CD)
* **Plateforme :** Projet Vercel rattaché au compte central `edpdrumadmin@gmail.com` et connecté directement au dépôt GitHub de l'église.
* **Pipeline automatique :** Chaque fusion (*merge*) sur la branche `main` déclenche automatiquement la compilation Next.js, la vérification TypeScript et le déploiement sur le réseau Edge mondial de Vercel (avec retour arrière instantané en un clic en cas d'anomalie).
* **Variables d'environnement sécurisées (Vercel) :**
  * `NEXT_PUBLIC_SANITY_PROJECT_ID` et `NEXT_PUBLIC_SANITY_DATASET` (`production`)
  * `SANITY_API_READ_TOKEN` *(jeton serveur en lecture seule)*
  * `SANITY_REVALIDATE_SECRET` *(clé secrète du webhook de rafraîchissement)*
  * `RESEND_API_KEY` *(clé d'envoi des courriels de formulaire)*

### 5.2. Configuration DNS chez Namecheap (`edpd.ca`)

| Type | Hôte | Valeur cible | Rôle |
| :--- | :--- | :--- | :--- |
| **`A`** | `@` | `76.76.21.21` | Pointe le domaine racine `edpd.ca` vers Vercel. |
| **`CNAME`** | `www` | `cname.vercel-dns.com` | Redirige `www.edpd.ca` vers `edpd.ca`. |
| **`MX` / `TXT`** | `@` | Enregistrements Namecheap & Resend *(SPF / DKIM)* | Active la réception des alias `*@edpd.ca` et authentifie l'envoi des formulaires pour éviter le classement en pourriel. |

* **Certificat SSL/TLS :** Généré et renouvelé automatiquement par Vercel (`https://edpd.ca`).

### 5.3. Routage des courriels et formulaires
* **Alias officiels (`*@edpd.ca`) :** Configuration de la redirection courriel gratuite de **Namecheap** pour acheminer `info@edpd.ca`, `louange@edpd.ca` et `priere@edpd.ca` vers `edpdrumadmin@gmail.com`.
* **Formulaires du site (`/api/contact`) :** Validation stricte des champs côté serveur, protection anti-pourriel (*honeypot* + limitation de fréquence), puis envoi via **Resend** vers `edpdrumadmin@gmail.com` avec objet préfixé (`[Requête de prière]` ou `[Contact]`).

---

## 6. Sécurité, Contrôle d'accès (RBAC) & Préparation V2

### 6.1. Gestion des accès et rôles dans Sanity (`edpd.ca/studio`)
L'accès à l'interface d'administration (`/studio`) est protégé par l'authentification Sanity (connexion Google ou courriel/mot de passe) avec séparation stricte des permissions :

| Profil Sanity | Compte / Équipe | Permissions techniques |
| :--- | :--- | :--- |
| **Administrator** | `edpdrumadmin@gmail.com` | Accès total : gestion des membres, schémas, jetons API et paramètres globaux (`siteSettings`). |
| **Éditeur Louange** | Responsable louange | Lecture/écriture/publication limitée à `worshipPlan` et `song`. |
| **Éditeur Enseignement** | Responsables études bibliques | Lecture/écriture/publication limitée à `bibleStudySeries` et `bibleStudyLesson`. |
| **Éditeur Communication** | Secrétariat / médias | Lecture/écriture/publication sur `activityAlbum`, `sermonVideo`, `pageContent` et `siteSettings`. |

### 6.2. Sécurité applicative et protection des routes
* **Cloisonnement des jetons :** Aucun jeton d'écriture Sanity n'est présent dans l'application publique ; le jeton serveur possède uniquement des droits de lecture (`Viewer`).
* **Protection des endpoints API :**
  * `/api/revalidate` rejette toute requête ne portant pas une signature HMAC valide correspondant à `SANITY_REVALIDATE_SECRET`.
  * `/api/contact` applique une validation de schéma (Zod) et un filtrage anti-bot avant tout appel à Resend.
* **En-têtes HTTP de sécurité :** Activation via `next.config.ts` de `X-Frame-Options: DENY` (hors `/studio`), `X-Content-Type-Options: nosniff` et `Referrer-Policy: strict-origin-when-cross-origin`.

### 6.3. Extensibilité de l'architecture pour la V2
L'architecture modulaire permet d'ajouter les fonctionnalités V2 sans refonte :
* **Dons & Dîmes en ligne :** Ajout d'une page `/donner` et d'une route `/api/donations` raccordée à **Stripe** (ou intégration **Zeffy** à 0 % de frais pour les organismes enregistrés au Canada).
* **Événements & Inscriptions :** Extension du schéma `activityAlbum` en événement daté avec formulaire d'inscription dédié.
* **Stockage média externe (si besoin) :** Possibilité de brancher **Cloudflare R2** sur le composant galerie si le volume d'archives dépasse à terme les 5 Go gratuits de Sanity.