import { HeartHandshake } from 'lucide-react';
import { defineField, defineType } from 'sanity';

export const donationPageType = defineType({
  name: 'donationPage',
  title: 'Page Dons',
  type: 'document',
  icon: HeartHandshake,
  groups: [
    { name: 'header', title: 'En-tête', default: true },
    { name: 'interac', title: 'Virement Interac' },
    { name: 'building', title: 'Projet Local' },
    { name: 'card', title: 'Carte de crédit' },
    { name: 'tax', title: 'Reçus fiscaux' },
  ],
  fields: [
    /* En-tête */
    defineField({
      name: 'title',
      title: 'Titre principal',
      type: 'object',
      group: 'header',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: "Soutenir l'œuvre de Dieu",
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: "Supporting God's Work",
        }),
      ],
    }),
    defineField({
      name: 'subtitle',
      title: 'Sous-titre',
      type: 'object',
      group: 'header',
      description:
        "Court texte inspirant sur la générosité et la mission de l'EDPD à Drummondville.",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
        }),
      ],
    }),
    defineField({
      name: 'bibleVerse',
      title: 'Verset biblique',
      type: 'object',
      group: 'header',
      description: 'Exemple : 2 Corinthiens 9:7',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 2,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 2,
        }),
      ],
    }),

    /* Virement Interac */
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
      description:
        'Consignes claires : préciser Dîme, Offrande ou Projet Local dans le message du virement ainsi que le nom complet pour le reçu officiel.',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
        }),
      ],
    }),

    /* Projet d'achat du local */
    defineField({
      name: 'buildingProjectEnabled',
      title: "Afficher le projet d'achat du local",
      type: 'boolean',
      group: 'building',
      initialValue: true,
    }),
    defineField({
      name: 'buildingProjectTitle',
      title: 'Titre du projet',
      type: 'object',
      group: 'building',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: 'Projet : Achat de notre local',
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: 'Project: Purchasing Our Church Building',
        }),
      ],
    }),
    defineField({
      name: 'buildingProjectDescription',
      title: 'Description du projet',
      type: 'object',
      group: 'building',
      description:
        "Vision d'un lieu permanent pour accueillir l'assemblée, le culte des enfants et la communauté à Drummondville.",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 4,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 4,
        }),
      ],
    }),
    defineField({
      name: 'buildingInteracMemo',
      title: 'Mot-clé Interac pour le projet',
      type: 'string',
      group: 'building',
      initialValue: 'Projet Local',
      description:
        'Mot-clé à inscrire dans le message du virement Interac (ex. « Projet Local »).',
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

    /* Dons par carte de crédit */
    defineField({
      name: 'cardDonationEnabled',
      title: 'Activer les dons par carte de crédit',
      type: 'boolean',
      group: 'card',
      initialValue: false,
      description:
        'Cochez lorsque votre plateforme de paiement sécurisée est prête.',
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
      description:
        "Information sur l'émission des reçus officiels de dons de bienfaisance par l'EDPD.",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Page Dons',
        subtitle: 'Virement Interac, Projet Local & Dons en ligne',
      };
    },
  },
});
