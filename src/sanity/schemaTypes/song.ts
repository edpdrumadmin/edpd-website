import { defineField, defineType } from 'sanity';

const LANGUAGE_LABELS: Record<string, string> = {
  FR: 'Fr.',
  KR: 'Kr.',
  EN: 'En.',
};

export const songType = defineType({
  name: 'song',
  title: 'Répertoire de chants',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Titre du chant',
      type: 'string',
      description: 'Titre principal du chant dans sa langue d’origine.',
      validation: (rule) => rule.required().error('Le titre du chant est requis.'),
    }),
    defineField({
      name: 'language',
      title: 'Langue',
      type: 'string',
      options: {
        list: [
          { title: 'Français (FR)', value: 'FR' },
          { title: 'Créole haïtien (KR)', value: 'KR' },
          { title: 'Anglais (EN)', value: 'EN' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'FR',
      validation: (rule) => rule.required().error('La langue du chant est requise.'),
    }),
    defineField({
      name: 'hymnBook',
      title: 'Recueil',
      type: 'string',
      options: {
        list: [
          { title: "Chants d'Espérance (C.E)", value: 'C.E' },
          { title: 'Libre / Chorale', value: 'Libre' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'C.E',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'hymnNumber',
      title: 'Numéro dans le recueil',
      type: 'string',
      description: 'Ex. « 305 », « 89 » (laisse vide pour un chant libre).',
      hidden: ({ document }) => document?.hymnBook === 'Libre',
    }),
    defineField({
      name: 'defaultKey',
      title: 'Tonalité habituelle',
      type: 'string',
      description: 'Tonalité musicale habituelle à l’église (ex. C, D, E, F, G, A, Bb).',
    }),
    defineField({
      name: 'lyrics',
      title: 'Paroles (optionnel)',
      type: 'text',
      rows: 10,
      description: 'Paroles complètes ou couplets clés pour affichage sur téléphone pendant le culte.',
    }),
  ],
  orderings: [
    {
      title: 'Titre (A → Z)',
      name: 'titleAsc',
      by: [{ field: 'title', direction: 'asc' }],
    },
    {
      title: 'Numéro de recueil',
      name: 'hymnNumberAsc',
      by: [
        { field: 'hymnBook', direction: 'asc' },
        { field: 'hymnNumber', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: {
      title: 'title',
      language: 'language',
      hymnBook: 'hymnBook',
      hymnNumber: 'hymnNumber',
      defaultKey: 'defaultKey',
    },
    prepare({ title, language, hymnBook, hymnNumber, defaultKey }) {
      const langLabel = language ? LANGUAGE_LABELS[language] ?? language : '';
      const parts: string[] = [];

      if (hymnBook === 'C.E' && hymnNumber) {
        parts.push(`${hymnNumber} ${langLabel} C.E`.trim());
      } else if (hymnBook === 'Libre') {
        parts.push(language ? `Libre (${language})` : 'Libre');
      } else if (language) {
        parts.push(language);
      }

      if (defaultKey) {
        parts.push(`Ton : ${defaultKey}`);
      }

      return {
        title: title || 'Chant sans titre',
        subtitle: parts.join(' • '),
      };
    },
  },
});
