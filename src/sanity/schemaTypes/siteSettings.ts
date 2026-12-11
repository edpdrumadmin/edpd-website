import { defineField, defineType } from 'sanity';

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Paramètres du site',
  type: 'document',
  groups: [
    { name: 'general', title: 'Identité & Pied de page', default: true },
    { name: 'contact', title: 'Coordonnées & Culte' },
    { name: 'social', title: 'Réseaux sociaux' },
    { name: 'announcement', title: "Bandeau d'annonce" },
    { name: 'access', title: 'Accès Membres' },
  ],
  fields: [
    defineField({
      name: 'churchName',
      title: "Nom de l'église",
      type: 'object',
      group: 'general',
      description:
        "Nom officiel affiché dans le pied de page et les informations pratiques (optionnel — repli automatique si vide).",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: 'Église de Dieu de la Prophétie de Drummondville',
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: 'Church of God of Prophecy of Drummondville',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: 'Legliz Bondye Pwofesi Drummondville',
        }),
      ],
    }),
    defineField({
      name: 'shortTagline',
      title: 'Courte description (pied de page)',
      type: 'object',
      group: 'general',
      description:
        'Phrase courte affichée sous le logo dans le pied de page.',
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
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'text',
          rows: 2,
        }),
      ],
    }),
    defineField({
      name: 'address',
      title: 'Adresse complète',
      type: 'string',
      group: 'contact',
      description:
        'Adresse complète de l’église à Drummondville (utilisée dans le pied de page et comme repli sur Nous visiter).',
    }),
    defineField({
      name: 'googleMapsUrl',
      title: 'Lien direct Google Maps / Itinéraire',
      type: 'url',
      group: 'contact',
      description:
        'Lien direct Google Maps (ex. https://maps.app.goo.gl/...). Si vide, un lien est généré automatiquement à partir de l’adresse.',
      validation: (rule) =>
        rule.uri({
          scheme: ['http', 'https'],
        }),
    }),
    defineField({
      name: 'phone',
      title: 'Numéro de téléphone principal',
      type: 'string',
      group: 'contact',
      description: 'Exemple : +1 (819) 555-0199',
    }),
    defineField({
      name: 'email',
      title: 'Courriel de contact',
      type: 'string',
      group: 'contact',
      description: 'Exemple : contact@edpd.ca',
    }),
    defineField({
      name: 'sundayServiceTime',
      title: "Horaire du culte du dimanche (bandeau d'accueil)",
      type: 'object',
      group: 'contact',
      description: 'Ex. Dimanche · 09h30 – 12h30',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: 'Dimanche · 09h30',
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: 'Sunday · 9:30 AM',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: 'Dimanch · 09h30',
        }),
      ],
    }),
    defineField({
      name: 'sundaySchedule',
      title: 'Horaire principal du dimanche',
      type: 'object',
      group: 'contact',
      description: 'Exemple : Dimanche • 09h30 – 12h30',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'parkingNote',
      title: 'Note de stationnement',
      type: 'object',
      group: 'contact',
      description:
        'Exemple : Grand stationnement gratuit disponible directement sur place devant l’église.',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'socialLinks',
      title: 'Réseaux sociaux',
      type: 'object',
      group: 'social',
      description:
        'Liens vers les pages officielles de l’église (les icônes n’apparaissent que pour les champs remplis).',
      fields: [
        defineField({
          name: 'facebook',
          title: 'Facebook',
          type: 'url',
          validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
        }),
        defineField({
          name: 'youtube',
          title: 'YouTube',
          type: 'url',
          validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
        }),
        defineField({
          name: 'instagram',
          title: 'Instagram',
          type: 'url',
          validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
        }),
      ],
    }),
    defineField({
      name: 'announcementBanner',
      title: "Bandeau d'annonce (en haut du site)",
      type: 'object',
      group: 'announcement',
      description:
        'Affiche un bandeau discret tout en haut du site pour un événement spécial, un changement d’horaire ou une annonce importante.',
      fields: [
        defineField({
          name: 'enabled',
          title: "Activer le bandeau d'annonce",
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'text',
          title: "Texte de l'annonce",
          type: 'object',
          fields: [
            defineField({
              name: 'fr',
              title: 'Français (FR)',
              type: 'string',
            }),
            defineField({
              name: 'en',
              title: 'English (EN)',
              type: 'string',
            }),
          ],
        }),
        defineField({
          name: 'linkLabel',
          title: 'Texte du lien (optionnel)',
          type: 'object',
          description: 'Exemple : En savoir plus / Learn more',
          fields: [
            defineField({
              name: 'fr',
              title: 'Français (FR)',
              type: 'string',
            }),
            defineField({
              name: 'en',
              title: 'English (EN)',
              type: 'string',
            }),
          ],
        }),
        defineField({
          name: 'linkHref',
          title: 'Destination du lien (optionnel)',
          type: 'string',
          description:
            'Chemin interne (ex. /nos-services ou /nous-visiter) ou URL complète (https://...).',
        }),
      ],
    }),
    defineField({
      name: 'memberAccessCode',
      title: "Code d'accès espace Culte (Membres)",
      type: 'string',
      group: 'access',
      description:
        "Code partagé aux membres pour déverrouiller le Plan d'adoration et le Programme du dimanche. Défaut : EDPD2026 ou variable MEMBER_ACCESS_CODE.",
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Paramètres du site',
        subtitle: 'Coordonnées, réseaux sociaux & bandeau d’annonce',
      };
    },
  },
});
