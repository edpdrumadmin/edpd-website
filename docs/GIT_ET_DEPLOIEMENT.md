# Workflow Git, Déploiement Vercel & Domaine `edpd.ca`

Ce guide décrit la procédure officielle de développement, de mise en production et de gestion d'infrastructure pour le dépôt **`edpdrumadmin/edpd-website`**.

---

## 1. Stratégie de branches Git (`dev` → `main`)

Le dépôt repose sur deux branches durables :

| Branche | Usage | Déploiement Vercel |
| --- | --- | --- |
| **`dev`** | Branche active de développement, retouches UI et tests | Génère automatiquement un **Preview Deployment** (`https://edpd-website-git-dev-....vercel.app`) à chaque `git push origin dev`. |
| **`main`** | Branche de **production** stable | Déploie automatiquement sur **`https://edpd.ca`** et **`https://www.edpd.ca`**. |

### Procédure courante sur `dev`

```bash
# 1. Vérifier que l'on travaille bien sur dev et récupérer les derniers changements
git checkout dev
git pull origin dev

# 2. Après vos modifications, vérifier la qualité avant commit
npm run lint
npx tsc --noEmit
npm run build

# 3. Enregistrer et pousser sur dev
git status
git add .
git commit -m "feat: description claire de la modification"
git push origin dev
```

### Promouvoir `dev` vers `main` (Mise en production)

**Option recommandée — via GitHub Pull Request :**
1. Ouvrez le dépôt `https://github.com/edpdrumadmin/edpd-website`.
2. Créez une Pull Request de **`dev` → `main`**.
3. Testez l'URL de prévisualisation Vercel générée sur la PR (mobile + desktop, FR + EN, `/don`, `/nous-visiter`, `/nos-services`, `/acces-membre`, `/programme`, `/plan-adoration`).
4. Validez le merge dans `main` : Vercel lance immédiatement le build de production et met à jour `edpd.ca`.

**Option en ligne de commande (si autorisée) :**

```bash
git checkout main
git pull origin main
git merge dev
git push origin main
git checkout dev
```

> **Bon réflexe :** Ne faites jamais de commits directs sur `main` pour de nouvelles fonctionnalités ; passez toujours par `dev` puis vérifiez la prévisualisation Vercel.

---

## 2. Déploiement continu sur Vercel

### Paramètres recommandés du projet Vercel
- **Repository GitHub :** `edpdrumadmin/edpd-website`
- **Framework Preset :** `Next.js`
- **Production Branch :** `main`
- **Build Command :** `npm run build` (détecté automatiquement)
- **Install Command :** `npm install`
- **Node.js Version :** `22.x`

### Variables d'environnement requises sur Vercel

À configurer dans **Vercel Dashboard → Project → Settings → Environment Variables** (cocher *Production*, *Preview* et *Development* selon besoin) :

| Variable | Requis | Environnements | Valeur / Description |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | **Oui** | Production, Preview, Dev | Identifiant du projet Sanity CMS. |
| `NEXT_PUBLIC_SANITY_DATASET` | **Oui** | Production, Preview, Dev | `production` |
| `NEXT_PUBLIC_SANITY_API_VERSION` | **Oui** | Production, Preview, Dev | `2026-01-01` |
| `NEXT_PUBLIC_SITE_URL` | **Oui** | Production (`https://edpd.ca`) | URL canonique utilisée pour les métadonnées OpenGraph et liens de partage. |
| `MEMBER_ACCESS_CODE` | Recommandé | Production, Preview | Code de secours de l'espace Culte si `siteSettings.memberAccessCode` est vide dans Sanity (défaut ultime : `EDPD2026`). |
| `SANITY_API_READ_TOKEN` | Optionnel | Production, Preview | Jeton lecture seule si le dataset Sanity devient privé. |

> **Important :** Ne jamais committer `.env.local` ni aucun token Sanity (`SANITY_API_WRITE_TOKEN` ou `SANITY_API_READ_TOKEN`) dans Git. Le fichier `.gitignore` protège déjà `.env*`.

---

## 3. Gestion des noms de domaine (`edpd.ca`, `www.edpd.ca`) & SSL

### Configuration dans Vercel
1. Allez dans **Vercel Dashboard → Project → Settings → Domains**.
2. Ajoutez **`edpd.ca`** comme domaine principal (apex) et **`www.edpd.ca`** en redirection permanente `308` vers `https://edpd.ca` (ou l'inverse selon votre préférence canonique — le site utilise `https://edpd.ca` comme `NEXT_PUBLIC_SITE_URL`).

### Enregistrements DNS à configurer chez votre registraire de domaine
| Type | Nom / Hôte | Valeur | Rôle |
| --- | --- | --- | --- |
| `A` | `@` (`edpd.ca`) | `76.76.21.21` *(ou l'IP indiquée par Vercel dans l'écran Domains)* | Pointe la racine `edpd.ca` vers Vercel. |
| `CNAME` | `www` | `cname.vercel-dns.com.` *(ou la cible CNAME indiquée par Vercel)* | Pointe `www.edpd.ca` vers Vercel pour la redirection HTTPS. |

### Certificat SSL / HTTPS
- Dès la propagation DNS (généralement de 5 minutes à quelques heures), Vercel provisionne et renouvelle **automatiquement** le certificat TLS/SSL (Let's Encrypt) pour `edpd.ca` et `www.edpd.ca`.
- Vérifiez ensuite que `https://edpd.ca` et `https://www.edpd.ca` figurent bien dans **Sanity Manage → API → CORS origins** (voir [SANITY_ET_APIS.md](./SANITY_ET_APIS.md#3-configuration-cors-dans-sanity-manage)).

---

## 4. Checklist rapide avant chaque mise en production

- [ ] `npm run lint` et `npx tsc --noEmit` sans erreur.
- [ ] `npm run build` réussi localement ou sur la Preview Vercel de `dev`.
- [ ] Vérification mobile (`360px`–`430px`) de l'en-tête (`Don`, drapeau `FR | EN`, menu), `/don` (*above the fold*) et `/nous-visiter#acces-itineraire`.
- [ ] Test du verrouillage sur `/plan-adoration` et `/programme` en navigation privée (redirection `/acces-membre` → déverrouillage → téléchargement PDF du programme).
- [ ] Contenus Sanity publiés (bouton **Publish** dans `/studio`) pour les singletons `siteSettings`, `homePage`, `servicesPage`, `visitPage`, `donationPage`.
