import { defineArrayMember, defineField, defineType } from 'sanity';

export const homePageType = defineType({
  name: 'homePage',
  title: "Page d'accueil",
  type: 'document',
  fields: [
    defineField({
      name: 'heroSlides',
      title: 'Diapositives du Slider Hero',
      type: 'array',
      description:
        'Ajoute et réordonne les photos du carrousel principal (Pasteurs, Chœur d’adoration, Culte des enfants, etc.). Utilise le point focal (Hotspot) sur chaque photo pour préserver les visages.',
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
              title: 'Badge / Sur-titre',
              type: 'object',
              description:
                'Ex. « Équipe pastorale », « Louange & Adoration », « Culte des enfants • 2 à 13 ans »',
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
                  description: 'Ex. « Nous visiter », « Voir le plan d’adoration »',
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais (en-CA, optionnel)',
                  type: 'string',
                  description: 'Ex. « Plan your visit », « View worship plan »',
                }),
              ],
            }),
            defineField({
              name: 'ctaHref',
              title: 'Lien du bouton (optionnel)',
              type: 'string',
              description:
                'Ex. « /nous-visiter », « /plan-adoration », « /nos-services », « /etudes-bibliques »',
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
  ],
  preview: {
    select: {
      slides: 'heroSlides',
      media: 'heroSlides.0.image',
    },
    prepare({ slides, media }) {
      const count = Array.isArray(slides) ? slides.length : 0;
      return {
        title: "Page d'accueil",
        subtitle:
          count > 0
            ? `${count} diapositive${count > 1 ? 's' : ''} dans le slider`
            : 'Diapositives par défaut actives',
        media,
      };
    },
  },
});
