import { defineField, defineType } from 'sanity';

const STATUS_LABELS: Record<string, string> = {
  ongoing: 'En cours',
  completed: 'Terminée',
};

export const bibleStudySeriesType = defineType({
  name: 'bibleStudySeries',
  title: "Série d'étude biblique",
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Titre de la série',
      type: 'object',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'string',
          validation: (rule) =>
            rule.required().error('Le titre français de la série est requis.'),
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
      name: 'slug',
      title: 'Identifiant URL (Slug)',
      type: 'slug',
      description: 'Clique sur « Generate » pour créer le slug depuis le titre français.',
      options: {
        source: 'title.fr',
        maxLength: 96,
      },
      validation: (rule) => rule.required().error('Le slug de la série est requis.'),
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
          rows: 4,
        }),
        defineField({
          name: 'en',
          title: 'Anglais (en-CA, optionnel)',
          type: 'text',
          rows: 4,
        }),
      ],
    }),
    defineField({
      name: 'coverImage',
      title: 'Image de couverture',
      type: 'image',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'status',
      title: 'Statut de la série',
      type: 'string',
      options: {
        list: [
          { title: 'En cours', value: 'ongoing' },
          { title: 'Terminée', value: 'completed' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'ongoing',
      validation: (rule) => rule.required(),
    }),
  ],
  orderings: [
    {
      title: 'Statut puis titre',
      name: 'statusTitle',
      by: [
        { field: 'status', direction: 'desc' },
        { field: 'title.fr', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: {
      title: 'title.fr',
      subtitle: 'title.en',
      status: 'status',
      media: 'coverImage',
    },
    prepare({ title, subtitle, status, media }) {
      const statusLabel = status ? STATUS_LABELS[status] ?? status : '';
      const info = [statusLabel, subtitle].filter(Boolean).join(' • ');

      return {
        title: title || 'Série sans titre',
        subtitle: info,
        media,
      };
    },
  },
});
