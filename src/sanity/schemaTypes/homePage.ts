import { defineArrayMember, defineField, defineType } from 'sanity';

export const homePageType = defineType({
  name: 'homePage',
  title: "Page d'accueil",
  type: 'document',
  groups: [
    { name: 'slider', title: 'Slider Hero', default: true },
    { name: 'pastors', title: 'Nos Pasteurs' },
  ],
  fields: [
    defineField({
      name: 'heroSlides',
      title: 'Diapositives du Slider Hero',
      type: 'array',
      group: 'slider',
      description:
        'Ajoute et réordonne les photos du carrousel principal (Pasteurs, Chœur d’adoration, Assemblée, etc.). Utilise le point focal (Hotspot) sur chaque photo pour préserver les visages.',
      of: [
        defineArrayMember({
          name: 'slideItem',
          title: 'Diapositive',
          type: 'object',
          fields: [
            defineField({
              name: 'image',
              title: 'Photo de la diapositive',
              type: 'image',
              options: {
                hotspot: true,
              },
              validation: (rule) =>
                rule.required().error('La photo de la diapositive est requise.'),
            }),
            defineField({
              name: 'badge',
              title: 'Sur-titre discret',
              type: 'object',
              description:
                'Ex. « Bienvenue à Drummondville », « Louange & Adoration »',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (fr-CA)',
                  type: 'string',
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais (en-CA, optionnel)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'title',
              title: 'Titre principal',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (fr-CA)',
                  type: 'string',
                  validation: (rule) =>
                    rule.required().error('Le titre français est requis.'),
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais (en-CA, optionnel)',
                  type: 'string',
                }),
              ],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'subtitle',
              title: "Texte d'accompagnement",
              type: 'object',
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
              ],
            }),
            defineField({
              name: 'ctaLabel',
              title: 'Texte du bouton (optionnel)',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (fr-CA)',
                  type: 'string',
                  description: 'Par défaut : « Nous visiter ce dimanche »',
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais (en-CA, optionnel)',
                  type: 'string',
                  description: 'Par défaut : « Visit Us This Sunday »',
                }),
              ],
            }),
            defineField({
              name: 'ctaHref',
              title: 'Lien du bouton (optionnel)',
              type: 'string',
              description: 'Par défaut : « /nous-visiter »',
            }),
          ],
          preview: {
            select: {
              title: 'title.fr',
              badge: 'badge.fr',
              media: 'image',
            },
            prepare({ title, badge, media }) {
              return {
                title: title || 'Diapositive sans titre',
                subtitle: badge || '',
                media,
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: 'pastorsSection',
      title: 'Section Nos Pasteurs',
      type: 'object',
      group: 'pastors',
      description:
        "Présentation et mot de bienvenue de l'équipe pastorale affichés sous le slider d'accueil.",
      fields: [
        defineField({
          name: 'photo',
          title: 'Photo des pasteurs',
          type: 'image',
          options: {
            hotspot: true,
          },
          description:
            'Photo portrait chaleureuse des pasteurs (utilise le Hotspot pour centrer les visages).',
        }),
        defineField({
          name: 'eyebrow',
          title: 'Sur-titre',
          type: 'object',
          fields: [
            defineField({
              name: 'fr',
              title: 'Français (fr-CA)',
              type: 'string',
              initialValue: 'Nos Pasteurs',
            }),
            defineField({
              name: 'en',
              title: 'Anglais (en-CA)',
              type: 'string',
              initialValue: 'Our Pastors',
            }),
          ],
        }),
        defineField({
          name: 'names',
          title: 'Noms des pasteurs',
          type: 'string',
          description: 'Ex. « Pasteur Niber Goin & Pasteure ... »',
        }),
        defineField({
          name: 'title',
          title: 'Titre de la section',
          type: 'object',
          fields: [
            defineField({
              name: 'fr',
              title: 'Français (fr-CA)',
              type: 'string',
              initialValue: 'Un mot de bienvenue de nos pasteurs',
            }),
            defineField({
              name: 'en',
              title: 'Anglais (en-CA)',
              type: 'string',
              initialValue: 'A Welcome Word from Our Pastors',
            }),
          ],
        }),
        defineField({
          name: 'bio',
          title: "Message d'accueil / Biographie",
          type: 'object',
          fields: [
            defineField({
              name: 'fr',
              title: 'Français (fr-CA)',
              type: 'text',
              rows: 5,
            }),
            defineField({
              name: 'en',
              title: 'Anglais (en-CA, optionnel)',
              type: 'text',
              rows: 5,
            }),
          ],
        }),
      ],
    }),
  ],
  preview: {
    select: {
      slides: 'heroSlides',
      pastorNames: 'pastorsSection.names',
      media: 'heroSlides.0.image',
    },
    prepare({ slides, pastorNames, media }) {
      const count = Array.isArray(slides) ? slides.length : 0;
      const parts = [
        count > 0
          ? `${count} diapositive${count > 1 ? 's' : ''}`
          : 'Slider par défaut',
        pastorNames || '',
      ].filter(Boolean);

      return {
        title: "Page d'accueil",
        subtitle: parts.join(' • '),
        media,
      };
    },
  },
});
