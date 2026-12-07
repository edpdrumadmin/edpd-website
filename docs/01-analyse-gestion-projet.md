# EDPD — Document 1 : Analyse & Gestion de Projet

**Plateforme Web Officielle — Église de Dieu de la Prophétie de Drummondville (`edpd.ca`)**

* **Projet :** Plateforme Web Officielle — Église de Dieu de la Prophétie de Drummondville (EDPD)
* **Version :** 1.0 *(Document complet validé)*
* **Date :** 7 décembre 2026
* **Langues cibles :** Français canadien (`fr-CA` — langue par défaut), Anglais canadien (`en-CA`)

---

## Sommaire du document

1. Contexte & Audit de l'existant
2. Identité, Public Cible, Langues & Domaine
3. Périmètre Fonctionnel — V1 vs V2 (focus Plan d'adoration & Études bibliques)
4. Stratégie de Contenu & Workflow de Publication (Sanity CMS)
5. Roadmap & Jalons (Approche incrémentale par modules)
6. Budget Estimatif
7. Gouvernance, Propriété & Risques

---

## 1. Contexte & Audit de l'existant

### 1.1. Présentation de l'église
L'**Église de Dieu de la Prophétie de Drummondville (EDPD)** est une assemblée chrétienne locale profondément ancrée au sein de la communauté haïtienne de Drummondville (Québec). La vie communautaire, la louange et l'enseignement s'y vivent naturellement autour des cultes dominicaux, des réunions de prière et des temps d'étude biblique, en français et en créole haïtien, tout en s'inscrivant dans le contexte bilingue canadien.

### 1.2. État des lieux des outils et de la présence numérique actuels
Aujourd'hui, les contenus et l'organisation de l'église reposent sur plusieurs outils séparés :
* **Chaîne YouTube officielle :** Héberge les diffusions en direct et rediffusions des cultes et services de l'église.
* **Page Facebook officielle :** Canal principal utilisé pour la communication courante, les annonces et le lien social avec les membres.
* **Page Notion (déroulement du culte et louange) :** Outil interne utilisé chaque dimanche pour structurer le plan d'adoration et l'ordre complet du culte (date, leader, choristes, backup, tonalités globales *Adoration* et *Kompa*, blocs de chants numérotés avec références *Chants d'Espérance* FR/KR, prière d'invocation, lectures bibliques et message).
* **Base technique amorcée :** Le nom de domaine `edpd.ca` a déjà été réservé et un dépôt Git a été initialisé par un collaborateur à partir d'un template générique (les accès ont été transférés).

### 1.3. Limites de la situation actuelle
* **Dispersion de l'information :** Les visiteurs et les membres doivent naviguer entre Facebook, YouTube et des outils internes sans disposer d'un point d'entrée officiel centralisé et structuré.
* **Template initial inadapté (décision de refonte complète) :** L'ébauche déposée sur Git repose sur un template générique qui ne répond ni à l'identité de l'église ni à ses besoins fonctionnels réels. Le projet repartira donc d'une base neuve et propre sur le dépôt existant, sans réutiliser le code du template.
* **Outils opérationnels déconnectés du site :** La gestion hebdomadaire des plans d'adoration sur Notion reste isolée de l'écosystème numérique de l'église et oblige à maintenir un outil externe séparé.
* **Absence d'espace structuré pour l'enseignement :** Aucune plateforme ne permet actuellement d'archiver, organiser et rendre accessibles les séries d'études bibliques de manière claire et durable.

### 1.4. Objectifs du projet
Concevoir et déployer la plateforme web officielle de l'Église de Dieu de la Prophétie de Drummondville (`edpd.ca`) sur une architecture moderne pilotée par **Sanity CMS**, articulée autour de quatre piliers :
1. **Vitrine communautaire bilingue (`fr-CA` / `en-CA`) :** Offrir une porte d'entrée accueillante, mobile-first et crédible pour les nouveaux visiteurs comme pour les membres, intégrant les cultes YouTube et les informations essentielles de l'église.
2. **Module « Plan d'adoration » (Chantier prioritaire #1) :** Remplacer le workflow Notion par un module dédié sur le site, géré via Sanity CMS, centralisant chaque dimanche le leader, les choristes, le backup, les tonalités, les chants et l'ordre liturgique du culte.
3. **Module « Études bibliques » (Chantier stratégique) :** Concevoir un espace pensé sur mesure pour structurer, publier et faciliter la consultation des études bibliques de l'assemblée.
4. **Autonomie éditoriale :** Permettre aux responsables concernés (louange, enseignement, administration) de publier et mettre à jour leurs contenus directement depuis Sanity Studio sans toucher au code.

---

## 2. Identité, Public Cible, Langues & Domaine

### 2.1. Identité de l'église & Positionnement
* **Nom officiel :** Église de Dieu de la Prophétie de Drummondville *(en anglais : Church of God of Prophecy of Drummondville)* — sigle **EDPD**.
* **Affiliation :** Membre de l'Église de Dieu de la Prophétie du Canada (**COGOP Canada**).
* **Identité culturelle & spirituelle :** Une communauté chrétienne chaleureuse, intergénérationnelle et accueillante, portée par la richesse de la culture haïtienne (louange vivante, adorations et rythmes kompa, étude approfondie de la Parole) et ouverte à toute la population de Drummondville et des environs.
* **Direction visuelle :** Un design lumineux, sobre et moderne, conçu en priorité pour le mobile (*Mobile-First*), mettant en valeur la vie réelle de l'assemblée (photos authentiques des cultes et de la communauté) et facilitant l'accès rapide aux ressources spirituelles.

### 2.2. Publics cibles
Le site s'adresse à trois profils principaux :
1. **Les nouveaux visiteurs et chercheurs spirituels (Drummondville et région) :** Personnes ou familles cherchant une église locale qui ont besoin de connaître les horaires, l'adresse, l'ambiance des cultes et ce à quoi s'attendre lors d'une première visite.
2. **Les membres et ouvriers de l'église :** Fidèles, chantres, musiciens, lecteurs et responsables qui consultent chaque semaine le **Plan d'adoration**, les **Études bibliques**, les rediffusions de cultes et les annonces communautaires.
3. **La communauté élargie et les partenaires :** Visiteurs d'autres assemblées COGOP au Canada ou à l'international, famille et amis suivant les cultes à distance via YouTube.

### 2.3. Stratégie linguistique (`fr-CA` / `en-CA`)
* **Langue par défaut :** Français canadien (`fr-CA`), reflétant l'ancrage local à Drummondville.
* **Langue secondaire :** Anglais canadien (`en-CA`), pour servir les jeunes générations bilingues, les visiteurs anglophones et le réseau national canadien.
* **Fonctionnement technique :**
  * L'ensemble de l'interface (navigation, boutons, formulaires, fiches pratiques) est bilingue (`edpd.ca` par défaut en `fr-CA`, et `edpd.ca/en` en `en-CA`).
  * Dans Sanity CMS, chaque page ou étude biblique peut être rédigée en français et accompagnée de sa version anglaise (avec repli fluide vers le français si une traduction est en cours).
  * **Coexistence culturelle :** Les titres et paroles de chants (notamment les *Chants d'Espérance* en créole haïtien et en français) conservent leur langue originale au sein des plans d'adoration.

### 2.4. Stratégie de domaine et présence web

| Élément | Valeur / Configuration | Rôle |
| :--- | :--- | :--- |
| **Domaine principal** | `edpd.ca` *(hébergé/géré chez Namecheap)* | Adresse officielle unique de la plateforme web (HTTPS / SSL actif). |
| **Compte administratif central & courriels** | `edpdrumadmin@gmail.com` *(et alias `*@edpd.ca` selon besoin)* | Compte central de gestion des plateformes (GitHub, Sanity, hébergement) et réception des formulaires de contact/prière. |
| **Canaux connectés** | Chaîne YouTube EDPD & Page Facebook EDPD | Intégration des cultes vidéo sur le site et renvoi vers les réseaux sociaux officiels. |

---

## 3. Périmètre Fonctionnel — V1 vs V2

### 3.1. Version 1 (Lancement / MVP)
La V1 regroupe l'essentiel de la vitrine communautaire de l'église et les deux modules opérationnels prioritaires, entièrement pilotés par Sanity CMS :

#### A. Vitrine communautaire & Accueil des visiteurs
* **Page d'accueil dynamique (`fr-CA` / `en-CA`) :**
  * Bannière principale (Hero) avec message d'accueil, horaires des cultes et adresse à Drummondville.
  * Accès rapide vers la dernière rediffusion YouTube, le **Plan d'adoration** de la semaine et les dernières **Études bibliques**.
  * Bouton d'action direct vers la page *« Nouveau ici ? »*.
* **Page « Nouveau ici ? » :** Guide concret de la première visite (déroulement d'un culte, ambiance et louange, accueil des enfants, adresse avec lien Google Maps / itinéraire, formulaire optionnel pour annoncer sa visite).
* **Page « À propos » :** Histoire et vision de l'EDPD, confession de foi et affiliation à l'Église de Dieu de la Prophétie du Canada (COGOP Canada), présentation du pasteur et de l'équipe dirigeante.
* **Section « Cultes & Vidéos » :** Intégration fluide des diffusions en direct et rediffusions de la chaîne YouTube officielle (lecteur intégré, date, prédicateur, passage biblique et lien vers la chaîne).
* **Page « Prière & Contact » :** Formulaire permettant de soumettre une requête de prière (avec option *confidentiel*) ou une demande d'information, acheminé directement aux courriels officiels `@edpd.ca`.

#### B. Module 1 (Prioritaire) — Plan d'adoration & Déroulement du culte
Conçu pour remplacer directement la page Notion actuelle tout en s'adaptant parfaitement aux téléphones des musiciens, chantres et fidèles pendant le culte :
* **Fiche hebdomadaire du culte :**
  * **En-tête :** Date du culte, thème éventuel et statut de publication (*Brouillon* / *Publié* dans Sanity).
  * **Équipe musicale :** Leader de louange, Choristes, Backup.
  * **Tonalités globales :** *Tonalité Adoration* (ex. `E`) et *Tonalité Kompa* (ex. `C`).
* **Déroulement chronologique mixte (Timeline du culte) :**
  * **Blocs de chants numérotés** *(ex. `01 - Adoration`, `02 - Adoration`, `03 - Louange (Offrande)`, `04 - Sainte-Cène`)* avec tonalité spécifique du bloc si différente, liste des chants, langue (`FR` / `KR` / `EN`) et référence recueil *(ex. `305 Fr. C.E`, `89 Kr. C.E`)*.
  * **Blocs liturgiques intercalés** *(ordre libre modifiable dans Sanity)* : Prière d'invocation (intervenant), Lectures bibliques (lecteur + référence précise), Message / Prédication (prédicateur) et Annonces / moments spéciaux.
* **Répertoire centralisé de chants :** Base de chants réutilisables dans Sanity (titre, numéro *Chants d'Espérance*, langue, tonalité habituelle, et champ optionnel pour les paroles ou notes musicales) évitant de ressaisir les mêmes cantiques chaque semaine.
* **Visibilité, confort mobile & partage :** Page publique accessible facilement sur téléphone (sans friction de connexion pour les chantres et fidèles), bouton de partage rapide (WhatsApp / copie du lien) et consultation des archives des dimanches précédents.

#### C. Module 2 (Stratégique) — Études bibliques
Pensé pour structurer l'enseignement de l'église et le rendre facile à suivre, relire et partager :
* **Organisation par Séries & Thèmes :** Regroupement des leçons par série thématique (ex. *Les fondements de la foi*, *Étude sur les Actes*) ou par livre biblique, afin d'éviter une liste en vrac.
* **Fiche complète d'une étude biblique :**
  * Titre de la leçon, numéro dans la série, date et enseignant/intervenant.
  * Passages bibliques de référence mis en avant.
  * Contenu structuré : Introduction, plan détaillé de l'étude, points clés, versets d'appui et questions de réflexion/application.
  * Ressources complémentaires (optionnelles) : Support de cours téléchargeable (PDF) et/ou lien vidéo/audio si la séance a été enregistrée.
* **Navigation & Recherche :** Filtrage par série, thème ou livre de la Bible, barre de recherche par mot-clé et navigation fluide *« Leçon précédente / Leçon suivante »*.

### 3.2. Version 2 (Évolutions ultérieures)
Ces fonctionnalités sont prévues dans l'architecture dès le départ mais reportées après le lancement de la V1 :
* **Dons & Dîmes en ligne :** Intégration sécurisée (Stripe / virement Interac guidé) avec reçus.
* **Calendrier d'événements & Inscriptions :** Conventions, retraites, activités jeunesse/femmes/hommes avec formulaire d'inscription.
* **Espace Ministères & Petits groupes :** Présentation détaillée des départements (Jeunesse, École du dimanche, Louange, Intercession) et inscription aux groupes de maison.
* **Témoignages & Ressources :** Espace de partage de témoignages modérés et bibliothèque de ressources chrétiennes.

---

## 4. Stratégie de Contenu & Workflow de Publication (Sanity CMS)

### 4.1. Organisation des contenus dans Sanity Studio
Plutôt que de mélanger tous les formats dans un seul éditeur, **Sanity Studio** sera organisé en espaces clairs correspondant aux réalités de l'église :
* **Espace Louange & Cultes :**
  * *Plans d'adoration* (feuille de route hebdomadaire du dimanche).
  * *Répertoire de chants* (base centralisée des cantiques *Chants d'Espérance* FR/KR et chants libres, réutilisables sans ressaisie).
  * *Cultes vidéo* (liaison rapide par URL YouTube avec date, prédicateur et passage biblique).
* **Espace Enseignement (Études bibliques) :**
  * *Séries bibliques* (thème général, description, visuel).
  * *Leçons d'étude* (rattachées à une série ou publiées individuellement).
* **Espace Vitrine & Annonces :**
  * *Pages institutionnelles* (Accueil, *Nouveau ici ?*, *À propos*, horaires et coordonnées) en `fr-CA` et `en-CA`.
  * *Activités & Galeries* (albums photos d'événements spirituels et socio-culturels).
  * *Annonces / Bandeau d'alerte* (ex. changement d'horaire, convention, réunion spéciale).

### 4.2. Workflow hebdomadaire — Plan d'adoration (Remplacement de Notion)
Le processus est conçu pour prendre moins de 5 minutes depuis un téléphone ou un ordinateur :
1. **Duplication ou création :** Le responsable louange crée le plan du dimanche (ou duplique un modèle type).
2. **Sélection rapide :** Il choisit le leader, les choristes, le backup, les tonalités (*Adoration* et *Kompa*), puis sélectionne les chants depuis le répertoire existant (ou ajoute un nouveau chant à la volée) et intercale prière, lectures et prédication.
3. **Mode Brouillon en semaine :** Tant que le programme n'est pas finalisé, il reste en *Brouillon* (invisible sur le site public).
4. **Publication & partage WhatsApp :** Une fois prêt, un clic sur **Publier** met la page en ligne sur `edpd.ca` et génère un lien propre à partager dans le groupe WhatsApp de l'équipe et de l'église.

### 4.3. Conception souple du module « Études bibliques »
Pour éviter que le module d'études bibliques ne devienne lourd à maintenir ou trop rigide pour les enseignants, Sanity proposera trois niveaux de publication flexibles selon le matériel disponible :
* **Mode Express (5 min) :** Titre de la séance, date, enseignant, passage biblique principal, un court résumé et, si disponible, le lien vidéo YouTube/Facebook ou un fichier PDF de notes.
* **Mode Structuré (Complet) :** Ajout du plan de l'étude (grandes parties), des versets clés mis en avant et des questions de réflexion/discussion pour les membres.
* **Mode Parcours / Série :** Regroupement automatique de plusieurs leçons sous un même thème ou livre biblique (avec navigation *Leçon précédente / suivante*), permettant à un membre absent de rattraper facilement le fil.

### 4.4. Rôles et autonomie des équipes

| Rôle dans Sanity | Responsables concernés | Périmètre d'accès |
| :--- | :--- | :--- |
| **Éditeur Louange** | Responsable de la louange / musiciens désignés | Création et publication des *Plans d'adoration* et enrichissement du *Répertoire de chants*. |
| **Éditeur Enseignement** | Pasteur / responsables d'études bibliques | Publication des *Séries* et *Leçons d'études bibliques*. |
| **Éditeur Communication** | Secrétariat / équipe médias | Mise à jour des cultes YouTube, galeries d'activités, horaires, annonces et pages vitrine (`fr-CA` / `en-CA`). |
| **Administrateur Technique** | Responsable technique du projet (`edpdrumadmin@gmail.com`) | Structure des schémas Sanity, gestion des comptes, déploiement et sécurité. |

---

## 5. Roadmap & Jalons (Approche incrémentale par modules)

### 5.1. Planning prévisionnel par phases

| Phase | Objectifs principaux | Livrables clés | Durée indicative |
| :--- | :--- | :--- | :--- |
| **Phase 1 — Cadrage & Fondation technique** | Finaliser les documents (Gestion de projet + Architecture technique), nettoyer le dépôt Git existant, initialiser le projet vierge et créer l'espace Sanity sous `edpdrumadmin@gmail.com`. | Documents validés (Google Docs + `/docs`), dépôt Git propre, projet Sanity initialisé. | Semaine 1 |
| **Phase 2 — Socle bilingue & Module 1 : Plan d'adoration** | Mettre en place l'architecture `fr-CA` / `en-CA`, les schémas Sanity (*Répertoire de chants* + *Plan d'adoration*) et l'interface mobile-first de consultation du dimanche. | Module *Plan d'adoration* fonctionnel en préproduction + premiers cantiques saisis (remplacement effectif de Notion). | Semaines 2 et 3 |
| **Phase 3 — Module 2 : Études bibliques** | Développer les schémas Sanity (*Séries* & *Leçons* en modes Express/Structuré/Parcours) et les pages publiques de lecture, filtrage et navigation entre leçons. | Module *Études bibliques* opérationnel + publication d'une première série pilote. | Semaine 4 |
| **Phase 4 — Vitrine communautaire, Activités & Cultes YouTube** | Développer la page d'accueil dynamique, *Nouveau ici ?*, *À propos*, les galeries d'activités, l'intégration des cultes YouTube et le formulaire *Prière & Contact*. | Site complet en environnement de préproduction (*staging*) avec contenus `fr-CA` / `en-CA` intégrés. | Semaines 5 et 6 |
| **Phase 5 — Recette, DNS Namecheap & Mise en ligne** | Tester l'expérience mobile, configurer les enregistrements DNS chez **Namecheap** pour `edpd.ca` (SSL/HTTPS), former les responsables sur Sanity Studio et ouvrir le site officiel. | Site en production sur `https://edpd.ca`, guides rapides remis aux équipes louange et enseignement. | Semaine 7 |

### 5.2. Jalons clés (Checkpoints de validation)
* **Jalon 1 (Fin Semaine 1) :** Documents de cadrage et d'architecture validés, environnement de développement prêt.
* **Jalon 2 (Fin Semaine 3 — Jalon opérationnel #1) :** Premier dimanche préparé et partagé depuis le module **Plan d'adoration** du site (arrêt de Notion).
* **Jalon 3 (Fin Semaine 4 — Jalon opérationnel #2) :** Publication des premières **Études bibliques** sur la plateforme.
* **Jalon 4 (Fin Semaine 7 — Lancement officiel) :** Bascule DNS sur **Namecheap** et ouverture publique de **`edpd.ca`**.

---

## 6. Budget Estimatif

### 6.1. Coûts récurrents d'infrastructure et services (V1)

| Poste | Solution / Fournisseur retenu | Coût estimé (CAD) | Fréquence |
| :--- | :--- | :--- | :--- |
| **Nom de domaine (`edpd.ca`)** | Namecheap *(déjà acquis)* | ~15 $ à 20 $ CAD | Annuel (renouvellement) |
| **Hébergement Web & SSL** | Vercel ou Cloudflare Pages *(offre gratuite)* | 0 $ CAD | Mensuel |
| **Gestionnaire de contenu (CMS)** | Sanity.io *(offre gratuite — largement suffisante pour le volume d'une église)* | 0 $ CAD | Mensuel |
| **Dépôt de code & CI/CD** | GitHub *(dépôt privé ou public)* | 0 $ CAD | Mensuel |
| **Courriels & Formulaires** | Redirections courriel Namecheap (`*@edpd.ca` vers `edpdrumadmin@gmail.com`) + service d'envoi transactionnel *(offre gratuite)* | 0 $ CAD | Mensuel |
| **Médias vidéo** | YouTube *(chaîne officielle existante)* | 0 $ CAD | Mensuel |

* **Total opérationnel V1 estimé :** **~15 $ à 20 $ CAD / an** (uniquement le renouvellement annuel du domaine `.ca` chez Namecheap).

### 6.2. Coûts optionnels (V2 / Évolutions futures)
* **Dons en ligne (Stripe / Zeffy) :** Aucun abonnement mensuel fixe (frais standards par transaction sur Stripe, ou 0 % de frais sur Zeffy pour les organismes à but non lucratif / églises enregistrées au Canada).
* **Boîte courriel professionnelle dédiée (optionnelle) :** Google Workspace ou Namecheap Private Email (~15 $ à 85 $ CAD/an par boîte si une messagerie complète `@edpd.ca` est souhaitée au-delà de la simple redirection vers `edpdrumadmin@gmail.com`).

---

## 7. Gouvernance, Propriété & Risques

### 7.1. Propriété des actifs numériques de l'église
Afin de garantir la pérennité du projet indépendamment des changements de bénévoles ou de responsables techniques, l'ensemble des actifs numériques appartient officiellement à l'**Église de Dieu de la Prophétie de Drummondville** et est rattaché au compte administratif central **`edpdrumadmin@gmail.com`** :
* **Nom de domaine (`edpd.ca`) :** Détenu dans le compte **Namecheap** de l'église (vérifier que le contact titulaire et l'adresse courriel de récupération pointent bien vers `edpdrumadmin@gmail.com`).
* **Dépôt Git (code source) :** Hébergé sous une organisation ou un compte GitHub contrôlé par `edpdrumadmin@gmail.com` (reprise propre du dépôt existant après archivage ou nettoyage du template initial).
* **Espace Sanity CMS & Hébergement :** Créés et administrés par `edpdrumadmin@gmail.com`, avec attribution d'accès nominatifs par rôle aux responsables (Louange, Enseignement, Communication).

### 7.2. Transition avec l'ébauche initiale
* Le dépôt Git initialisé par le collaborateur est conservé comme point de départ administratif, mais les fichiers du template générique seront remplacés par la nouvelle architecture propre (avec possibilité de conserver une branche d'archive `archive/template-initial` par courtoisie).

### 7.3. Identification et maîtrise des risques

| Risque identifié | Impact | Probabilité | Mesure de prévention / mitigation |
| :--- | :--- | :--- | :--- |
| **Dispersion des accès / perte d'un compte clé** | Élevé | Faible | Centralisation de tous les comptes maîtres (Namecheap, GitHub, Sanity, hébergeur) sous `edpdrumadmin@gmail.com` avec authentification à deux facteurs (2FA). |
| **Abandon de la mise à jour hebdomadaire du Plan d'adoration** | Moyen | Faible | Formulaire Sanity ultra-rapide (< 5 min), duplication d'un modèle de dimanche et répertoire de chants pré-rempli. |
| **Surcharge éditoriale sur les Études bibliques ou la traduction EN-CA** | Moyen | Moyen | Trois niveaux de publication (Express, Structuré, Parcours) et repli automatique vers le français (`fr-CA`) si la version anglaise (`en-CA`) n'est pas encore saisie. |
| **Oubli du renouvellement annuel de `edpd.ca`** | Élevé | Faible | Activation du renouvellement automatique sur Namecheap et alerte calendrier 30 jours avant l'échéance. |