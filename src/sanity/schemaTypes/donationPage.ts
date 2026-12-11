import { HeartHandshake } from 'lucide-react';
import { defineField, defineType } from 'sanity';

const DEFAULT_TITLE = {
  fr: "Soutenir l'œuvre de Dieu",
  en: "Supporting God's Work",
  ht: 'Soutni travay Bondye a',
};

const DEFAULT_SUBTITLE = {
  fr: "Votre générosité permet à l'Église de Dieu de la Prophétie de Drummondville d'annoncer l'Évangile, d'accompagner les familles et de bâtir un avenir durable pour notre communauté.",
  en: 'Your generosity empowers the Church of God of Prophecy of Drummondville to share the Gospel, care for families, and build a lasting home for our community.',
  ht: 'Jenerozite ou pèmèt Legliz Bondye Pwofesi Drummondville anonse Levanjil la, akonpaye fanmi yo epi bati yon avni solid pou kominote nou an.',
};

const DEFAULT_BIBLE_VERSE = {
  fr: "« Que chacun donne comme il l'a résolu en son cœur, sans tristesse ni contrainte ; car Dieu aime celui qui donne avec joie. » — 2 Corinthiens 9:7",
  en: '“Each of you should give what you have decided in your heart to give, not reluctantly or under compulsion, for God loves a cheerful giver.” — 2 Corinthians 9:7',
  ht: '« Se pou chak moun bay jan li deside nan kè li, san regrè ni fòse ; paske Bondye renmen moun ki bay ak kè kontan. » — 2 Korentyen 9:7',
};

const DEFAULT_INTERAC_INSTRUCTIONS = {
  fr: 'Précisez le type de don (Dîme, Offrande ou Projet Local) dans le message du virement ainsi que votre nom complet et votre courriel pour le reçu officiel.',
  en: 'Please specify the gift designation (Tithe, Offering, or Building Fund) in the transfer message along with your full name and email for your official tax receipt.',
  ht: 'Presize tip don an (Dim, Ofrann oswa Projet Local) nan mesaj virman an ansanm ak non konplè ou pou resi ofisyèl la.',
};

const DEFAULT_LOCAL_PROJECT_TITLE = {
  fr: "Projet d'achat de notre futur local",
  en: 'Future Church Building Fund',
  ht: 'Pwojè acha pwòp lokal nou an',
};

const DEFAULT_LOCAL_PROJECT_DESCRIPTION = {
  fr: "Nous prions et bâtissons ensemble pour acquérir notre propre lieu de culte à Drummondville / Saint-Nicéphore — un sanctuaire accueillant pour l'assemblée, des espaces adaptés au culte des enfants et un point d'ancrage durable pour servir les familles de la région.",
  en: "We are praying and building together toward purchasing our permanent church building in Drummondville / Saint-Nicéphore — a welcoming sanctuary for worship, dedicated spaces for Children's Church, and a lasting home to serve families across our community.",
  ht: 'N ap priye epi bati ansanm pou nou achte pwòp lokal legliz nou nan Drummondville / Saint-Nicéphore — yon sanktyè akeyan pou asanble a, espas pou kilt timoun yo ak yon kay dirab pou sèvi fanmi rejyon an.',
};

const DEFAULT_LOCAL_PROJECT_PAYPAL_URL =
  'https://www.paypal.com/donate?campaign_id=TTD8QFECAGJRN';

const DEFAULT_LOCAL_PROJECT_PAYPAL_LABEL = {
  fr: 'Soutenir le projet via PayPal',
  en: 'Support the project via PayPal',
  ht: 'Soutni pwojè a sou PayPal',
};

const DEFAULT_LOCAL_PROJECT_INTERAC_MEMO = {
  fr: 'Projet Local',
  en: 'Building Fund',
  ht: 'Projet Local',
};

const DEFAULT_TAX_RECEIPT_NOTE = {
  fr: "Reçu officiel pour fins d'impôt émis en fin d'année. Précisez votre nom complet et la destination (Dîme, Offrande ou Projet Local) dans le message du virement.",
  en: 'Official charitable tax receipt issued at year-end. Please include your full name and gift designation (Tithe, Offering, or Building Fund) in the transfer message.',
  ht: 'Resi ofisyèl pou enpo yo remèt nan fen ane a. Ekri non konplè ou ak destinasyon an (Dim, Ofrann oswa Projet Local) nan mesaj virman an.',
};

export const donationPageType = defineType({
  name: 'donationPage',
  title: 'Page Dons',
  type: 'document',
  icon: HeartHandshake,
  groups: [
    { name: 'header', title: 'En-tête', default: true },
    { name: 'interac', title: 'Dîmes & Offrandes (Interac)' },
    { name: 'building', title: "Projet d'achat du local & Campagnes" },
    { name: 'card', title: 'Carte de crédit (général)' },
    { name: 'tax', title: 'Reçus fiscaux' },
  ],
  fields: [
    /* En-tête */
    defineField({
      name: 'title',
      title: 'Titre principal',
      type: 'object',
      group: 'header',
      initialValue: DEFAULT_TITLE,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: DEFAULT_TITLE.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: DEFAULT_TITLE.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: DEFAULT_TITLE.ht,
        }),
      ],
    }),
    defineField({
      name: 'subtitle',
      title: 'Sous-titre',
      type: 'object',
      group: 'header',
      initialValue: DEFAULT_SUBTITLE,
      description:
        "Court texte inspirant sur la générosité et la mission de l'EDPD à Drummondville.",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_SUBTITLE.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_SUBTITLE.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_SUBTITLE.ht,
        }),
      ],
    }),
    defineField({
      name: 'bibleVerse',
      title: 'Verset biblique',
      type: 'object',
      group: 'header',
      initialValue: DEFAULT_BIBLE_VERSE,
      description: 'Exemple : 2 Corinthiens 9:7',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 2,
          initialValue: DEFAULT_BIBLE_VERSE.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 2,
          initialValue: DEFAULT_BIBLE_VERSE.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'text',
          rows: 2,
          initialValue: DEFAULT_BIBLE_VERSE.ht,
        }),
      ],
    }),

    /* Virement Interac (Dîmes & Offrandes régulières) */
    defineField({
      name: 'interacEnabled',
      title: 'Activer le Virement Interac',
      type: 'boolean',
      group: 'interac',
      initialValue: true,
    }),
    defineField({
      name: 'interacEmail',
      title: 'Adresse courriel Virement Interac',
      type: 'string',
      group: 'interac',
      initialValue: 'edpd.direction@gmail.com',
      description: 'Courriel officiel recevant les virements Interac.',
    }),
    defineField({
      name: 'interacInstructions',
      title: 'Consignes Virement Interac',
      type: 'object',
      group: 'interac',
      initialValue: DEFAULT_INTERAC_INSTRUCTIONS,
      description:
        'Consignes claires : préciser Dîme, Offrande ou Projet Local dans le message du virement ainsi que le nom complet pour le reçu officiel.',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_INTERAC_INSTRUCTIONS.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_INTERAC_INSTRUCTIONS.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_INTERAC_INSTRUCTIONS.ht,
        }),
      ],
    }),

    /* Projet d'achat du local & Campagnes (Champs principaux éditables & pré-remplis) */
    defineField({
      name: 'localProjectEnabled',
      title: "Afficher la section Projet d'achat du local",
      type: 'boolean',
      group: 'building',
      initialValue: true,
    }),
    defineField({
      name: 'localProjectTitle',
      title: 'Titre du projet',
      type: 'object',
      group: 'building',
      initialValue: DEFAULT_LOCAL_PROJECT_TITLE,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_TITLE.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_TITLE.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_TITLE.ht,
        }),
      ],
    }),
    defineField({
      name: 'localProjectDescription',
      title: 'Description du projet',
      type: 'object',
      group: 'building',
      initialValue: DEFAULT_LOCAL_PROJECT_DESCRIPTION,
      description:
        "Texte éditorial présentant la vision d'acquisition du bâtiment à Drummondville / Saint-Nicéphore.",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 4,
          initialValue: DEFAULT_LOCAL_PROJECT_DESCRIPTION.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 4,
          initialValue: DEFAULT_LOCAL_PROJECT_DESCRIPTION.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'text',
          rows: 4,
          initialValue: DEFAULT_LOCAL_PROJECT_DESCRIPTION.ht,
        }),
      ],
    }),
    defineField({
      name: 'localProjectPaypalUrl',
      title: 'Lien de la campagne PayPal',
      type: 'url',
      group: 'building',
      initialValue: DEFAULT_LOCAL_PROJECT_PAYPAL_URL,
      description:
        'URL complète de la campagne PayPal dédiée au projet d’achat du local.',
      validation: (rule) =>
        rule.uri({
          scheme: ['https'],
        }),
    }),
    defineField({
      name: 'localProjectPaypalLabel',
      title: 'Libellé du bouton PayPal',
      type: 'object',
      group: 'building',
      initialValue: DEFAULT_LOCAL_PROJECT_PAYPAL_LABEL,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_PAYPAL_LABEL.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_PAYPAL_LABEL.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_PAYPAL_LABEL.ht,
        }),
      ],
    }),
    defineField({
      name: 'localProjectInteracMemo',
      title: 'Mention à inscrire pour le Virement Interac',
      type: 'object',
      group: 'building',
      initialValue: DEFAULT_LOCAL_PROJECT_INTERAC_MEMO,
      description:
        'Mot-clé exact à indiquer dans le message du virement Interac (ex. « Projet Local » / « Building Fund »).',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_INTERAC_MEMO.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_INTERAC_MEMO.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: DEFAULT_LOCAL_PROJECT_INTERAC_MEMO.ht,
        }),
      ],
    }),
    defineField({
      name: 'buildingGoalAmount',
      title: 'Objectif financier ($ CAD, optionnel)',
      type: 'number',
      group: 'building',
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'buildingRaisedAmount',
      title: 'Montant recueilli à ce jour ($ CAD, optionnel)',
      type: 'number',
      group: 'building',
      validation: (rule) => rule.min(0),
    }),
    defineField({
      name: 'showBuildingProgress',
      title: 'Afficher la barre de progression sur le site',
      type: 'boolean',
      group: 'building',
      initialValue: false,
      description:
        'Cochez pour afficher publiquement la barre de progression financière dès que l’objectif est défini.',
    }),

    /* Anciens champs Projet Local conservés masqués pour rétrocompatibilité sans perte de données */
    defineField({
      name: 'buildingProjectEnabled',
      title: "Afficher le projet d'achat du local (ancien champ)",
      type: 'boolean',
      group: 'building',
      hidden: true,
    }),
    defineField({
      name: 'buildingProjectTitle',
      title: 'Titre du projet (ancien champ)',
      type: 'object',
      group: 'building',
      hidden: true,
      fields: [
        defineField({ name: 'fr', title: 'Français (FR)', type: 'string' }),
        defineField({ name: 'en', title: 'English (EN)', type: 'string' }),
      ],
    }),
    defineField({
      name: 'buildingProjectDescription',
      title: 'Description du projet (ancien champ)',
      type: 'object',
      group: 'building',
      hidden: true,
      fields: [
        defineField({ name: 'fr', title: 'Français (FR)', type: 'text' }),
        defineField({ name: 'en', title: 'English (EN)', type: 'text' }),
      ],
    }),
    defineField({
      name: 'buildingInteracMemo',
      title: 'Mot-clé Interac (ancien champ)',
      type: 'string',
      group: 'building',
      hidden: true,
    }),

    /* Dons par carte de crédit (général) */
    defineField({
      name: 'cardDonationEnabled',
      title: 'Activer les dons par carte de crédit (général)',
      type: 'boolean',
      group: 'card',
      initialValue: false,
      description:
        'Cochez lorsque votre plateforme de paiement sécurisée pour les dîmes et offrandes régulières est prête.',
    }),
    defineField({
      name: 'cardDonationProvider',
      title: 'Fournisseur de paiement (optionnel)',
      type: 'string',
      group: 'card',
      options: {
        list: [
          { title: 'Zeffy', value: 'zeffy' },
          { title: 'Stripe', value: 'stripe' },
          { title: 'Tithe.ly', value: 'tithely' },
          { title: 'Autre / Personnalisé', value: 'custom' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
    }),
    defineField({
      name: 'cardDonationUrl',
      title: 'Lien de paiement sécurisé externe (optionnel)',
      type: 'url',
      group: 'card',
      description: 'URL complète du portail de don sécurisé (https://...).',
      validation: (rule) =>
        rule.uri({
          scheme: ['https'],
        }),
    }),

    /* Reçus fiscaux */
    defineField({
      name: 'taxReceiptNote',
      title: 'Note sur les reçus fiscaux officiels',
      type: 'object',
      group: 'tax',
      initialValue: DEFAULT_TAX_RECEIPT_NOTE,
      description:
        "Information sur l'émission des reçus officiels de dons de bienfaisance par l'EDPD.",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_TAX_RECEIPT_NOTE.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_TAX_RECEIPT_NOTE.en,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'text',
          rows: 3,
          initialValue: DEFAULT_TAX_RECEIPT_NOTE.ht,
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Page Dons',
        subtitle: 'Virement Interac, Projet Local (PayPal) & Dons en ligne',
      };
    },
  },
});
