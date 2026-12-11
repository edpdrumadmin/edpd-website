import { defineArrayMember, defineField, defineType } from 'sanity';

export const visitPageType = defineType({
  name: 'visitPage',
  title: 'Page Nous visiter',
  type: 'document',
  groups: [
    { name: 'hero', title: 'En-tête & Accueil', default: true },
    { name: 'location', title: 'Lieu, Horaires & Carte' },
    { name: 'expectations', title: "À quoi s'attendre" },
  ],
  fields: [
    defineField({
      name: 'heroImage',
      title: "Photo intérieure de l'assemblée",
      type: 'image',
      group: 'hero',
      options: {
        hotspot: true,
      },
      description:
        "Photo lumineuse de la salle ou de l'assemblée affichée en arrière-plan du bandeau d'accueil.",
    }),
    defineField({
      name: 'title',
      title: 'Titre de la page',
      type: 'object',
      group: 'hero',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'string',
          initialValue: 'Nous visiter',
          validation: (rule) =>
            rule.required().error('Le titre français est requis.'),
        }),
        defineField({
          name: 'en',
          title: 'Anglais (en-CA)',
          type: 'string',
          initialValue: 'Plan Your Visit',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (ht)',
          type: 'string',
          initialValue: 'Vizite nou',
        }),
      ],
    }),
    defineField({
      name: 'subtitle',
      title: "Sous-titre / Message d'accueil",
      type: 'object',
      group: 'hero',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'text',
          rows: 3,
        }),
        defineField({
          name: 'en',
          title: 'Anglais (en-CA, optionnel)',
          type: 'text',
          rows: 3,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (ht, opsyonèl)',
          type: 'text',
          rows: 3,
        }),
      ],
    }),
    defineField({
      name: 'venueName',
      title: 'Nom du lieu / salle (optionnel)',
      type: 'string',
      group: 'location',
      description:
        "Ex. « Église de Dieu de la Prophétie de Drummondville » ou nom du centre/local.",
    }),
    defineField({
      name: 'address',
      title: 'Adresse complète à Drummondville',
      type: 'string',
      group: 'location',
      description:
        'Adresse complète utilisée pour la carte Google Maps et les liens GPS.',
      validation: (rule) =>
        rule.required().error("L'adresse complète à Drummondville est requise."),
    }),
    defineField({
      name: 'accessNote',
      title: "Précision d'accès / stationnement / porte d'entrée",
      type: 'object',
      group: 'location',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'text',
          rows: 3,
          description:
            "Ex. « Stationnement gratuit à l'arrière. Entrée principale par la porte latérale. »",
        }),
        defineField({
          name: 'en',
          title: 'Anglais (en-CA, optionnel)',
          type: 'text',
          rows: 3,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (ht, opsyonèl)',
          type: 'text',
          rows: 3,
        }),
      ],
    }),
    defineField({
      name: 'serviceTimes',
      title: 'Horaires des cultes',
      type: 'array',
      group: 'location',
      of: [
        defineArrayMember({
          name: 'serviceTime',
          title: 'Horaire',
          type: 'object',
          fields: [
            defineField({
              name: 'day',
              title: 'Jour',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'string',
                  description: 'Ex. « Dimanche »',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
                  type: 'string',
                  description: 'Ex. « Sunday »',
                }),
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (HT)',
                  type: 'string',
                  description: 'Egz. « Dimanch »',
                }),
              ],
            }),
            defineField({
              name: 'time',
              title: 'Heure',
              type: 'string',
              description: 'Ex. « 10h00 »',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'label',
              title: 'Intitulé de la réunion',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'string',
                  description: "Ex. « Culte d'adoration »",
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
                  type: 'string',
                  description: 'Ex. « Worship Service »',
                }),
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (HT)',
                  type: 'string',
                  description: 'Egz. « Sèvis adorasyon »',
                }),
              ],
            }),
          ],
          preview: {
            select: {
              day: 'day.fr',
              time: 'time',
              label: 'label.fr',
            },
            prepare({ day, time, label }) {
              return {
                title: [day, time].filter(Boolean).join(' • ') || 'Horaire',
                subtitle: label || '',
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: 'googleMapsEmbedUrl',
      title: "URL d'intégration Google Maps iframe (optionnel)",
      type: 'url',
      group: 'location',
      description:
        "Laisse vide pour générer automatiquement la carte à partir de l'adresse ci-dessus, ou colle l'URL src d'un iframe Google Maps.",
      validation: (rule) =>
        rule.uri({
          scheme: ['https'],
        }),
    }),
    defineField({
      name: 'expectations',
      title: "Repères d'une première visite (Ambiance, Tenue, Enfants)",
      type: 'array',
      group: 'expectations',
      description:
        'Jusqu’à 3 repères affichés dans la section « À quoi s’attendre ». Si vide, 3 repères par défaut sont affichés.',
      of: [
        defineArrayMember({
          name: 'visitExpectation',
          title: 'Repère',
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Titre',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'string',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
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
              name: 'description',
              title: 'Description',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'text',
                  rows: 3,
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
                  type: 'text',
                  rows: 3,
                }),
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (HT)',
                  type: 'text',
                  rows: 3,
                }),
              ],
            }),
          ],
          preview: {
            select: {
              title: 'title.fr',
              subtitle: 'description.fr',
            },
            prepare({ title, subtitle }) {
              return {
                title: title || 'Repère',
                subtitle: subtitle || '',
              };
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'title.fr',
      address: 'address',
      media: 'heroImage',
    },
    prepare({ title, address, media }) {
      return {
        title: title || 'Page Nous visiter',
        subtitle: address || 'Drummondville, Québec',
        media,
      };
    },
  },
});
