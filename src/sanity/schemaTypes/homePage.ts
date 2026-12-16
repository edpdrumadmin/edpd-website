import { defineArrayMember, defineField, defineType } from 'sanity';

export const homePageType = defineType({
  name: 'homePage',
  title: "Page d'accueil",
  type: 'document',
  groups: [
    { name: 'slider', title: 'Slider Hero', default: true },
    { name: 'events', title: 'Événements & Affiches' },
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
      name: 'specialEvents',
      title: 'Événements Spéciaux / Affiches à la Une',
      type: 'array',
      group: 'events',
      description:
        "Affiches éditoriales affichées sous le slider de la page d'accueil avec expiration automatique (fuseau America/Toronto).",
      of: [
        defineArrayMember({
          name: 'specialEventItem',
          title: 'Événement spécial',
          type: 'object',
          fields: [
            defineField({
              name: 'isActive',
              title: 'Actif sur la page d’accueil',
              type: 'boolean',
              initialValue: true,
            }),
            defineField({
              name: 'replaceHeroSlider',
              title: "Afficher à la place du slider principal jusqu'à expiration",
              type: 'boolean',
              description:
                "Lorsqu'activé, cet événement remplace temporairement le HeroSlider en pleine largeur jusqu'à sa date d'expiration (priorité au plus proche dans le temps).",
              initialValue: true,
            }),
            defineField({
              name: 'theme',
              title: 'Thème éditorial',
              type: 'string',
              options: {
                list: [
                  {
                    title: 'Chaleureux / Fête — Crème & Or',
                    value: 'warm',
                  },
                  {
                    title: 'Nocturne / Traversée — Bleu Nuit & Or',
                    value: 'nocturnal',
                  },
                ],
                layout: 'radio',
              },
              initialValue: 'warm',
            }),
            defineField({
              name: 'badge',
              title: 'Sur-titre / Date affichée',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (fr-CA)',
                  type: 'string',
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais (en-CA)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'title',
              title: "Titre de l'événement",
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
                  title: 'Anglais (en-CA)',
                  type: 'string',
                }),
              ],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'description',
              title: 'Description',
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
                  title: 'Anglais (en-CA)',
                  type: 'text',
                  rows: 3,
                }),
              ],
            }),
            defineField({
              name: 'scripture',
              title: 'Verset biblique (optionnel)',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (fr-CA)',
                  type: 'string',
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais (en-CA)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'location',
              title: 'Lieu / Adresse spécifique (optionnel)',
              type: 'string',
              description:
                "Laisser vide pour utiliser l'adresse habituelle de l'église. Renseigner si l'événement se tient dans une salle ou un lieu spécial (affiché sur l'affiche et dans le fichier .ics).",
            }),
            defineField({
              name: 'image',
              title: "Photo / Affiche de l'événement (optionnel)",
              type: 'image',
              options: {
                hotspot: true,
              },
            }),
            defineField({
              name: 'startDateTime',
              title: 'Date et heure de début (optionnel)',
              type: 'datetime',
              description:
                'Active le compteur à rebours et le bouton Ajouter au calendrier (.ics).',
            }),
            defineField({
              name: 'endDateTime',
              title: 'Date et heure de fin (optionnel)',
              type: 'datetime',
            }),
            defineField({
              name: 'expiresAt',
              title: 'Masquer automatiquement après',
              type: 'datetime',
              description:
                "Date et heure après laquelle l'affiche disparaît automatiquement de l'accueil (America/Toronto).",
              validation: (rule) =>
                rule
                  .required()
                  .error("La date d'expiration automatique est requise."),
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
                }),
                defineField({
                  name: 'en',
                  title: 'Anglais (en-CA)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'ctaHref',
              title: 'Lien du bouton (optionnel)',
              type: 'string',
              description: 'Ex. /nous-visiter',
            }),
          ],
          preview: {
            select: {
              title: 'title.fr',
              badge: 'badge.fr',
              isActive: 'isActive',
              theme: 'theme',
              media: 'image',
            },
            prepare({ title, badge, isActive, theme, media }) {
              const status = isActive === false ? '[Masqué] ' : '';
              const themeLabel =
                theme === 'nocturnal' ? 'Nocturne' : 'Chaleureux';
              return {
                title: `${status}${title || 'Événement sans titre'}`,
                subtitle: [themeLabel, badge].filter(Boolean).join(' • '),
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
