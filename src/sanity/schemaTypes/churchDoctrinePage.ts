import { BookMarked } from 'lucide-react';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { CHURCH_DOCTRINE_DEFAULTS } from '@/data/churchDoctrineDefault';

export const churchDoctrinePageType = defineType({
  name: 'churchDoctrinePage',
  title: 'Notre Foi & Principes',
  type: 'document',
  icon: BookMarked,
  fields: [
    defineField({
      name: 'pageTitle',
      title: 'Titre de la page',
      type: 'object',
      initialValue: CHURCH_DOCTRINE_DEFAULTS.pageTitle,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: CHURCH_DOCTRINE_DEFAULTS.pageTitle.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: CHURCH_DOCTRINE_DEFAULTS.pageTitle.en,
        }),
      ],
    }),
    defineField({
      name: 'pageSubtitle',
      title: 'Sous-titre éditorial',
      type: 'object',
      initialValue: CHURCH_DOCTRINE_DEFAULTS.pageSubtitle,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
          initialValue: CHURCH_DOCTRINE_DEFAULTS.pageSubtitle.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
          initialValue: CHURCH_DOCTRINE_DEFAULTS.pageSubtitle.en,
        }),
      ],
    }),
    defineField({
      name: 'editionNote',
      title: "Mention d'édition",
      type: 'object',
      initialValue: CHURCH_DOCTRINE_DEFAULTS.editionNote,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: CHURCH_DOCTRINE_DEFAULTS.editionNote.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: CHURCH_DOCTRINE_DEFAULTS.editionNote.en,
        }),
      ],
    }),
    defineField({
      name: 'chapters',
      title: 'Chapitres officiels (01 à 07)',
      type: 'array',
      description:
        "Chaque chapitre et sous-section est pré-rempli avec le texte intégral officiel de l'EDPD (Modifié Septembre 2025) et peut être modifié librement.",
      initialValue: CHURCH_DOCTRINE_DEFAULTS.chapters.map((chapter) => ({
        _type: 'doctrineChapter',
        slugId: chapter.id,
        number: chapter.number,
        title: chapter.title,
        intro: chapter.intro,
        signature: chapter.signature,
        subsections: chapter.subsections.map((sub) => ({
          _type: 'doctrineSubsection',
          slugId: sub.id,
          title: sub.title,
          body: sub.body,
        })),
      })),
      of: [
        defineArrayMember({
          name: 'doctrineChapter',
          title: 'Chapitre',
          type: 'object',
          fields: [
            defineField({
              name: 'slugId',
              title: "Identifiant d'ancre (URL)",
              type: 'string',
              description: 'Ex. declaration-de-foi',
            }),
            defineField({
              name: 'number',
              title: 'Numéro',
              type: 'string',
              description: 'Ex. 01, 02, 03…',
            }),
            defineField({
              name: 'title',
              title: 'Titre du chapitre',
              type: 'object',
              fields: [
                defineField({ name: 'fr', title: 'Français (FR)', type: 'string' }),
                defineField({ name: 'en', title: 'English (EN)', type: 'string' }),
              ],
            }),
            defineField({
              name: 'intro',
              title: 'Introduction du chapitre (optionnel)',
              type: 'object',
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
              name: 'subsections',
              title: 'Sous-sections du chapitre',
              type: 'array',
              of: [
                defineArrayMember({
                  name: 'doctrineSubsection',
                  title: 'Sous-section',
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'slugId',
                      title: 'Identifiant',
                      type: 'string',
                    }),
                    defineField({
                      name: 'title',
                      title: 'Titre de la sous-section',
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
                      name: 'body',
                      title: 'Texte intégral',
                      type: 'object',
                      fields: [
                        defineField({
                          name: 'fr',
                          title: 'Français (FR)',
                          type: 'text',
                          rows: 10,
                        }),
                        defineField({
                          name: 'en',
                          title: 'English (EN)',
                          type: 'text',
                          rows: 10,
                        }),
                      ],
                    }),
                  ],
                  preview: {
                    select: {
                      title: 'title.fr',
                    },
                    prepare({ title }) {
                      return {
                        title: title || 'Sous-section',
                      };
                    },
                  },
                }),
              ],
            }),
            defineField({
              name: 'signature',
              title: 'Signature (optionnel)',
              type: 'string',
              description: 'Ex. Pasteurs Nikes GOIN et Samuel BAUCICAUT',
            }),
          ],
          preview: {
            select: {
              number: 'number',
              title: 'title.fr',
            },
            prepare({ number, title }) {
              return {
                title: [number, title].filter(Boolean).join(' · ') || 'Chapitre',
              };
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Notre Foi & Principes',
        subtitle: "Guide officiel d'affiliation et de doctrine EDPD",
      };
    },
  },
});
