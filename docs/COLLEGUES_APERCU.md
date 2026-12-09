# Aperçu du projet `edpd.ca` — Guide pour les collègues et responsables

Ce document résume de manière simple et concrète l'architecture du site web de l'**Église de Dieu de la Prophétie de Drummondville (`edpd.ca`)**, les outils utilisés au quotidien et la façon dont les mises à jour arrivent en ligne.

---

## 1. Pourquoi cette stack technique ?

- **Next.js (App Router) + TypeScript** : offre un site rapide sur téléphone (priorité absolue pour les membres le dimanche matin), fiable grâce au typage strict, et capable de gérer aussi bien les pages publiques que la sécurité de l'espace membres sans serveur séparé.
- **Tailwind CSS** : assure une identité visuelle uniforme (Indigo royal `#312E81`, Rouge flamme `#DC2626`, Or `#D97706`) sur toutes les pages et toutes les tailles d'écran.
- **next-intl (`fr-CA` / `en-CA`)** : garantit une expérience bilingue fluide (français par défaut sans préfixe, anglais sous `/en/...`) avec changement de langue instantané depuis l'en-tête.
- **Sanity CMS intégré (`/studio`)** : évite de devoir modifier le code pour changer une photo, un horaire, un chant, un programme du dimanche ou le code d'accès membres.
- **GitHub + Vercel** : chaque modification est historisée, testable sur une URL de prévisualisation (`dev`) avant d'être publiée officiellement sur `edpd.ca` (`main`).

---

## 2. Gérer le contenu au quotidien via `/studio`

Le tableau de bord d'administration est accessible directement à l'adresse :

- Production : `https://edpd.ca/studio`
- Local : `http://localhost:3000/studio`

La connexion se fait avec un compte autorisé sur le projet Sanity (Google, GitHub ou courriel).

### Organisation du menu dans Sanity Studio

1. **Louange & Cultes**
   - **Plans d'adoration (`worshipPlan`)** : déroulement musical du dimanche, équipe, tonalités, tenue de l'équipe et ordre du culte (affiché sur `/plan-adoration`).
   - **Programmes du dimanche (`sundayProgram`)** : saisi chaque mercredi ; alimente automatiquement `/programme` et le bouton **Télécharger le PDF**.
   - **Répertoire de chants (`song`)** : titres, recueils, numéros, tonalités par défaut et paroles.
   - **Équipe de louange (`worshipMember`)** : membres de l'équipe sélectionnables dans les plans.
2. **Études bibliques**
   - **Leçons d'étude (`bibleStudyLesson`)** & **Séries bibliques (`bibleStudySeries`)** : prêt pour les parcours d'enseignement.
3. **Vitrine & Accueil**
   - **Page d'accueil (`homePage`)** : diapositives du `HeroSlider` et section **Nos Pasteurs** (photo, noms, message de bienvenue).
   - **Page Nos Services (`servicesPage`)** : photos d'arrière-plan, Culte du dimanche, Service de prière en ligne (GoTo Meeting : ID, Code, téléphone dial-in, lien), Service de jeûne et Prière à domicile.
   - **Page Nous visiter (`visitPage`)** : photo intérieure, adresse, horaires, note d'accès, lien Google Maps et repères de première visite.
   - **Page Dons (`donationPage`)** : courriel Interac (`edpd.direction@gmail.com`), **Projet : Achat de notre local** (mot-clé `Projet Local`, objectif et barre de progression optionnelle), dons par carte de crédit (activables dès que Zeffy/Stripe est prêt) et note sur les reçus fiscaux.
4. **Paramètres du site (`siteSettings`)**
   - Nom de l'église, coordonnées, réseaux sociaux (Facebook, YouTube, Instagram), note de stationnement, **Bandeau d'annonce** activable en haut du site, et **Code d'accès espace Culte (`memberAccessCode`)**.

> **Temps de mise à jour :** Les pages publiques se revalident automatiquement environ **30 secondes** après avoir cliqué sur **Publish** dans `/studio`. Le code d'accès membre (`memberAccessCode`) est quant à lui lu en direct (`useCdn: false`) dès sa publication.

---

## 3. Sécurité & APIs en bref

- **Espace Culte protégé (`/plan-adoration` et `/programme`)** :
  - Inaccessible aux moteurs de recherche (`X-Robots-Tag: noindex, nofollow` + `robots: noindex`).
  - Protégé par le code membre partagé à l'assemblée : le visiteur saisit le code une seule fois sur `/acces-membre` et reste connecté **60 jours** sur son téléphone grâce à un cookie sécurisé `HttpOnly` (`edpd_member_access`).
  - L'API interne `POST /api/member-auth` valide le code côté serveur (le code n'est jamais exposé dans le navigateur) et `DELETE /api/member-auth` permet la déconnexion.
- **Modification du code membre** : un responsable peut changer le code à tout moment dans `/studio` → **Paramètres du site → Accès Membres**.

---

## 4. Comment les changements arrivent sur `edpd.ca`

Le dépôt GitHub (`edpdrumadmin/edpd-website`) fonctionne avec deux branches principales :

1. **`dev` (Développement & Tests)** : toutes les nouvelles fonctionnalités et retouches visuelles sont d'abord poussées sur `dev`. Vercel génère automatiquement une **URL de prévisualisation** privée pour valider le rendu sur téléphone et ordinateur.
2. **`main` (Production — `edpd.ca`)** : une fois la version `dev` validée, elle est fusionnée dans `main` (via Pull Request ou merge contrôlé). Vercel déploie alors automatiquement la nouvelle version sur `https://edpd.ca` en 1 à 2 minutes, sans interruption de service.

Pour les détails techniques complets, consulter :
- [SANITY_ET_APIS.md](./SANITY_ET_APIS.md)
- [GIT_ET_DEPLOIEMENT.md](./GIT_ET_DEPLOIEMENT.md)
