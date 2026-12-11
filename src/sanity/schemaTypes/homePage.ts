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
              title: 'Photo principale (PC / par défaut)',
              type: 'image',
              options: {
                hotspot: true,
              },
              validation: (rule) =>
                rule.custom((value, context) => {
                  const parent = context.parent as
                    | { visibility?: string; mobileImage?: unknown }
                    | undefined;
                  if (
                    !value &&
                    !(parent?.visibility === 'mobile' && parent?.mobileImage)
                  ) {
                    return 'La photo principale est requise (sauf si une photo mobile est fournie pour une diapositive mobile uniquement).';
                  }
                  return true;
                }),
            }),
            defineField({
              name: 'mobileImage',
              title:
                'Photo spécifique pour mobile (optionnel — format vertical recommandé)',
              type: 'image',
              options: {
                hotspot: true,
              },
              description:
                'Affichée uniquement sur les écrans mobiles (< 768px). Si vide, la photo principale est utilisée.',
            }),
            defineField({
              name: 'visibility',
              title: 'Affichage par appareil',
              type: 'string',
              options: {
                list: [
                  { title: 'Afficher sur PC et Mobile', value: 'all' },
                  { title: 'Ordinateur (PC) uniquement', value: 'desktop' },
                  { title: 'Mobile uniquement', value: 'mobile' },
                ],
                layout: 'dropdown',
              },
              initialValue: 'all',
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
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (ht, opsyonèl)',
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
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (ht, opsyonèl)',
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
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (ht, opsyonèl)',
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
                defineField({
                  name: 'ht',
                  title: 'Kreyòl ayisyen (ht, opsyonèl)',
                  type: 'string',
                  description: 'Par défaut : « Vizite nou dimanch sa a »',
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
              visibility: 'visibility',
              media: 'image',
              mobileMedia: 'mobileImage',
            },
            prepare({ title, badge, visibility, media, mobileMedia }) {
              const visLabel =
                visibility === 'desktop'
                  ? 'PC uniquement'
                  : visibility === 'mobile'
                    ? 'Mobile uniquement'
                    : '';
              const subtitle = [visLabel, badge].filter(Boolean).join(' • ');
              return {
                title: title || 'Diapositive sans titre',
                subtitle,
                media: media || mobileMedia,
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
            defineField({
              name: 'ht',
              title: 'Kreyòl ayisyen (ht)',
              type: 'string',
              initialValue: 'Pastè nou yo',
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
            defineField({
              name: 'ht',
              title: 'Kreyòl ayisyen (ht)',
              type: 'string',
              initialValue: 'Yon mo byenvini bò kote pastè nou yo',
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
            defineField({
              name: 'ht',
              title: 'Kreyòl ayisyen (ht, opsyonèl)',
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
