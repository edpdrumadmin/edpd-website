import { defineField, defineType } from 'sanity';

export const HYMN_BOOK_OPTIONS = [
  { title: "Chant d'espérance Français (CEF)", value: 'CEF' },
  { title: "Chant d'espérance Créole (CEK)", value: 'CEK' },
  { title: 'Mélodies Joyeuses Français (MJF)', value: 'MJF' },
  { title: 'Mélodies Joyeuses Créole (MJC)', value: 'MJC' },
  { title: 'Réveillons-nous chrétien (RN-C)', value: 'RN-C' },
  { title: 'Réveillons-Nous Français (R-NF)', value: 'R-NF' },
  { title: 'Réveillons-Nous Créole (R-NC)', value: 'R-NC' },
  { title: 'La voix du Réveil Français (LVRF)', value: 'LVRF' },
  { title: 'La voix du Réveil Créole (LVRC)', value: 'LVRC' },
  { title: "L'Ombre du Réveil (OR)", value: 'OR' },
  { title: 'Haïti chante Avec Radio-Lumière (HCARL)', value: 'HCARL' },
  { title: 'Écho des élus (EDE)', value: 'EDE' },
  { title: 'Chant libre / Chorale', value: 'Libre' },
] as const;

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
      validation: (rule) =>
        rule.required().error('Le titre du chant est requis.'),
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
      validation: (rule) =>
        rule.required().error('La langue du chant est requise.'),
    }),
    defineField({
      name: 'hymnBook',
      title: 'Recueil / Section',
      type: 'string',
      options: {
        list: [...HYMN_BOOK_OPTIONS],
      },
      initialValue: 'CEF',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'hymnNumber',
      title: 'Numéro dans le recueil',
      type: 'string',
      description: 'Ex. « 305 », « 89 », « 12 » (laisse vide pour un chant libre).',
      hidden: ({ document }) => document?.hymnBook === 'Libre',
    }),
    defineField({
      name: 'defaultKey',
      title: 'Tonalité habituelle',
      type: 'string',
      description:
        'Tonalité musicale habituelle à l’église (ex. C, D, E, F, G, A, Bb).',
    }),
    defineField({
      name: 'lyrics',
      title: 'Paroles (optionnel)',
      type: 'text',
      rows: 10,
      description:
        'Paroles complètes ou couplets clés pour affichage sur téléphone pendant le culte.',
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
      const parts: string[] = [];

      if (hymnBook && hymnBook !== 'Libre' && hymnNumber) {
        parts.push(`${hymnNumber} ${hymnBook}`);
      } else if (hymnBook === 'Libre') {
        parts.push(language ? `Libre (${language})` : 'Libre');
      } else if (hymnBook) {
        parts.push(hymnBook);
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
