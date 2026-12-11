import { defineArrayMember, defineField, defineType } from 'sanity';

const FORMAT_LABELS: Record<string, string> = {
  in_person: 'En présentiel',
  online: 'En ligne (GoToMeeting / Zoom)',
  home_prayer: 'À domicile (Maison)',
  hybrid: 'Présentiel & En ligne',
};

const isNotOnlineFormat = ({
  parent,
}: {
  parent?: { format?: string };
}): boolean => parent?.format !== 'online' && parent?.format !== 'hybrid';

export const servicesPageType = defineType({
  name: 'servicesPage',
  title: 'Page Nos Services',
  type: 'document',
  groups: [
    { name: 'hero', title: 'Bannière Hero', default: true },
    { name: 'services', title: 'Liste des services' },
  ],
  fields: [
    defineField({
      name: 'heroImage',
      title: 'Photo bannière pleine largeur (unique ou GIF)',
      type: 'image',
      group: 'hero',
      options: {
        hotspot: true,
      },
      description:
        'Photo unique ou GIF animé affiché si le diaporama ci-dessous est vide.',
    }),
    defineField({
      name: 'heroImages',
      title: "Photos d'arrière-plan (diaporama animé)",
      type: 'array',
      group: 'hero',
      description:
        'Ajoute plusieurs photos pour activer un diaporama automatique en fondu enchaîné (toutes les 5 s) avec léger zoom Ken Burns.',
      of: [
        defineArrayMember({
          type: 'image',
          options: {
            hotspot: true,
          },
        }),
      ],
    }),
    defineField({
      name: 'heroTitle',
      title: 'Titre principal',
      type: 'object',
      group: 'hero',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'string',
          initialValue: 'Nos Services',
          validation: (rule) =>
            rule.required().error('Le titre français est requis.'),
        }),
        defineField({
          name: 'en',
          title: 'Anglais (en-CA)',
          type: 'string',
          initialValue: 'Our Services',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (ht)',
          type: 'string',
          initialValue: 'Sèvis nou yo',
        }),
      ],
    }),
    defineField({
      name: 'heroSubtitle',
      title: 'Sous-titre',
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
      name: 'services',
      title: 'Services et réunions hebdomadaires',
      type: 'array',
      group: 'services',
      description:
        'Ajoute, modifie ou réordonne librement les services de l’église (culte du dimanche, prière en ligne, prière à domicile, jeunesse, etc.).',
      of: [
        defineArrayMember({
          name: 'serviceItem',
          title: 'Service',
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Nom du service',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'string',
                  description:
                    'Ex. « Culte du dimanche », « Service de prière en ligne »',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
                  type: 'string',
                  description:
                    'Ex. « Sunday Worship Service », « Online Prayer Service »',
                }),
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (HT)',
                  type: 'string',
                  description:
                    'Egz. « Sèvis dimanch », « Sèvis priyè anliy »',
                }),
              ],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'schedule',
              title: 'Horaire principal',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'string',
                  description: 'Ex. « Dimanche • 09h30 – 12h30 »',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
                  type: 'string',
                  description: 'Ex. « Sunday • 9:30 AM – 12:30 PM »',
                }),
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (HT)',
                  type: 'string',
                  description: 'Egz. « Dimanch · 09h30 – 12h30 »',
                }),
              ],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'subSchedule',
              title: 'Sous-horaire / précision (optionnel)',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'string',
                  description:
                    "Ex. « Incluant l'école du dimanche de 09h30 à 10h30 »",
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
                  type: 'string',
                  description:
                    'Ex. « Including Sunday School from 9:30 AM to 10:30 AM »',
                }),
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (HT)',
                  type: 'string',
                  description:
                    'Egz. « Enkli lekòl dimanch soti 09h30 rive 10h30 »',
                }),
              ],
            }),
            defineField({
              name: 'format',
              title: 'Format de la réunion',
              type: 'string',
              options: {
                list: [
                  { title: 'En présentiel', value: 'in_person' },
                  { title: 'En ligne (GoToMeeting / Zoom)', value: 'online' },
                  { title: 'À domicile (Maison)', value: 'home_prayer' },
                  { title: 'Présentiel & En ligne', value: 'hybrid' },
                ],
                layout: 'radio',
              },
              initialValue: 'in_person',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'locationOrPlatform',
              title: 'Lieu, secteur ou plateforme (optionnel)',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français',
                  type: 'string',
                  description:
                    'Ex. « Sanctuaire principal », « GoToMeeting » ou « Drummondville — dans les foyers »',
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais',
                  type: 'string',
                  description:
                    'Ex. « Main Sanctuary », « GoToMeeting » or « Drummondville — host homes »',
                }),
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (HT)',
                  type: 'string',
                  description:
                    'Egz. « Sanktyè prensipal », « GoToMeeting » oswa « Drummondville — lakay manm yo »',
                }),
              ],
            }),
            defineField({
              name: 'onlinePlatform',
              title: 'Plateforme en ligne',
              type: 'string',
              options: {
                list: [
                  { title: 'GoToMeeting', value: 'gotomeeting' },
                  { title: 'Zoom', value: 'zoom' },
                  { title: 'Google Meet', value: 'meet' },
                  { title: 'Autre', value: 'other' },
                ],
                layout: 'radio',
                direction: 'horizontal',
              },
              initialValue: 'gotomeeting',
              hidden: isNotOnlineFormat,
            }),
            defineField({
              name: 'meetingUrl',
              title: 'Lien direct pour rejoindre la réunion',
              type: 'url',
              description:
                'Ex. lien direct GoToMeeting, Zoom ou Google Meet.',
              hidden: isNotOnlineFormat,
              validation: (rule) =>
                rule.uri({
                  scheme: ['http', 'https'],
                }),
            }),
            defineField({
              name: 'meetingId',
              title: 'Numéro de réunion (ID)',
              type: 'string',
              description: 'Ex. « 123-456-789 »',
              hidden: isNotOnlineFormat,
            }),
            defineField({
              name: 'accessCode',
              title: "Code d'accès / Mot de passe",
              type: 'string',
              description: 'Ex. « 458-920-117 »',
              hidden: isNotOnlineFormat,
            }),
            defineField({
              name: 'dialInPhone',
              title:
                'Numéro de téléphone GoTo Meeting (optionnel — ex. +1 (647) 497-9391)',
              type: 'string',
              description:
                'Numéro d’appel audio affiché sur l’accueil, Nos Services et le pied de page.',
              hidden: isNotOnlineFormat,
            }),
            defineField({
              name: 'iosAppUrl',
              title:
                'Lien App Store (Apple) — laisser vide pour utiliser le lien officiel GoToMeeting/Zoom par défaut',
              type: 'url',
              hidden: isNotOnlineFormat,
              validation: (rule) =>
                rule.uri({
                  scheme: ['https'],
                }),
            }),
            defineField({
              name: 'androidAppUrl',
              title:
                'Lien Google Play (Android) — laisser vide pour utiliser le lien officiel GoToMeeting/Zoom par défaut',
              type: 'url',
              hidden: isNotOnlineFormat,
              validation: (rule) =>
                rule.uri({
                  scheme: ['https'],
                }),
            }),
            defineField({
              name: 'contactInfo',
              title:
                "Contact / Lien WhatsApp ou téléphone pour obtenir l'adresse à domicile",
              type: 'string',
              description:
                'Ex. https://wa.me/18195551234 ou tel:+18195551234',
              hidden: ({ parent }) => parent?.format !== 'home_prayer',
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
            defineField({
              name: 'highlight',
              title: 'Mettre ce service en avant (carte phare Indigo)',
              type: 'boolean',
              initialValue: false,
              description:
                'Affiche ce service en carte phare Indigo royal (#1E1B4B → #312E81).',
            }),
          ],
          preview: {
            select: {
              title: 'title.fr',
              schedule: 'schedule.fr',
              format: 'format',
              highlight: 'highlight',
            },
            prepare({ title, schedule, format, highlight }) {
              const formatLabel = format ? FORMAT_LABELS[format] ?? format : '';
              const subtitle = [
                schedule,
                formatLabel,
                highlight ? '★ Mis en avant' : '',
              ]
                .filter(Boolean)
                .join(' • ');

              return {
                title: title || 'Service sans titre',
                subtitle,
              };
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'heroTitle.fr',
      services: 'services',
      media: 'heroImage',
    },
    prepare({ title, services, media }) {
      const count = Array.isArray(services) ? services.length : 0;
      return {
        title: title || 'Page Nos Services',
        subtitle:
          count > 0
            ? `${count} service${count > 1 ? 's' : ''} configuré${count > 1 ? 's' : ''}`
            : 'Services par défaut actifs',
        media,
      };
    },
  },
});
