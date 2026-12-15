import { defineField, defineType } from 'sanity';
import {
  getHymnBookReferenceCode,
  getHymnBookSectionLabel,
  HYMN_BOOK_SECTIONS,
  isFreeSongBook,
} from '@/lib/hymnBooks';

export const HYMN_BOOK_OPTIONS = HYMN_BOOK_SECTIONS.map((section) => ({
  title: section.titleFr,
  value: section.value,
}));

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
      title: 'Section du répertoire',
      type: 'string',
      description:
        'Recueil ou section du répertoire musical (laisser vide pour un chant ancien du répertoire général).',
      options: {
        list: [...HYMN_BOOK_OPTIONS],
      },
      initialValue: 'CE_FR',
    }),
    defineField({
      name: 'hymnNumber',
      title: 'Numéro dans le recueil',
      type: 'string',
      description: 'Ex. « 305 », « 89 », « 12 » (laisse vide pour un chœur / chant libre).',
      hidden: ({ document }) =>
        isFreeSongBook(
          typeof document?.hymnBook === 'string' ? document.hymnBook : null,
        ),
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
      const rawBook = typeof hymnBook === 'string' ? hymnBook.trim() : '';
      const rawNumber = typeof hymnNumber === 'string' ? hymnNumber.trim() : '';
      const refCode = getHymnBookReferenceCode(rawBook);

      if (refCode && rawNumber) {
        parts.push(`${rawNumber} ${refCode}`);
      } else if (isFreeSongBook(rawBook)) {
        parts.push(language ? `Chœur (${language})` : 'Chœur');
      } else if (rawBook) {
        parts.push(getHymnBookSectionLabel(rawBook, 'fr'));
      } else {
        parts.push(
          rawNumber
            ? `${rawNumber} • Répertoire général`
            : 'Répertoire général',
        );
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
