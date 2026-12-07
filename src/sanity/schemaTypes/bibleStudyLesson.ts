import { defineArrayMember, defineField, defineType } from 'sanity';

export const bibleStudyLessonType = defineType({
  name: 'bibleStudyLesson',
  title: "Leçon d'étude biblique",
  type: 'document',
  groups: [
    { name: 'express', title: 'Vidéo & Essentiel', default: true },
    { name: 'structured', title: 'Notes structurées' },
    { name: 'resources', title: 'Questions & PDF' },
  ],
  fields: [
    defineField({
      name: 'videoUrl',
      title: 'Lien vidéo YouTube, Shorts ou Facebook',
      type: 'url',
      group: 'express',
      description:
        'Colle un lien YouTube (watch, youtu.be, Shorts) ou Facebook Live. La miniature et le lecteur sont générés automatiquement.',
      validation: (rule) => [
        rule.uri({ scheme: ['http', 'https'] }),
        rule
          .required()
          .warning(
            'Il est recommandé d’ajouter un lien vidéo pour afficher le lecteur en tête de leçon.',
          ),
      ],
    }),
    defineField({
      name: 'videoDuration',
      title: 'Durée de la vidéo (optionnel)',
      type: 'string',
      group: 'express',
      description: 'Ex. « 8 min », « 15 min »',
    }),
    defineField({
      name: 'title',
      title: 'Titre de la leçon',
      type: 'object',
      group: 'express',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'string',
          validation: (rule) =>
            rule.required().error('Le titre français de la leçon est requis.'),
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
      group: 'express',
      description:
        'Clique sur « Generate » pour créer le slug depuis le titre français.',
      options: {
        source: 'title.fr',
        maxLength: 96,
      },
      validation: (rule) =>
        rule.required().error('Le slug de la leçon est requis.'),
    }),
    defineField({
      name: 'date',
      title: 'Date de la séance',
      type: 'date',
      group: 'express',
      options: {
        dateFormat: 'YYYY-MM-DD',
      },
      validation: (rule) =>
        rule.required().error('La date de la séance est requise.'),
    }),
    defineField({
      name: 'teacher',
      title: 'Enseignant / Intervenant',
      type: 'string',
      group: 'express',
      description: 'Ex. « Pasteur Niber GOIN »',
    }),
    defineField({
      name: 'series',
      title: 'Série biblique (optionnel)',
      type: 'reference',
      group: 'express',
      to: [{ type: 'bibleStudySeries' }],
      description:
        'Rattache cette leçon à une série ou laisse vide pour une étude ponctuelle.',
    }),
    defineField({
      name: 'lessonNumber',
      title: 'Numéro de la leçon dans la série',
      type: 'number',
      group: 'express',
      description:
        'Ex. 1, 2, 3… (utilisé pour la navigation Leçon précédente / suivante).',
      validation: (rule) => rule.integer().positive(),
    }),
    defineField({
      name: 'mainScriptures',
      title: 'Passages bibliques principaux',
      type: 'array',
      group: 'express',
      of: [defineArrayMember({ type: 'string' })],
      description: 'Ex. « Actes 2 : 1-13 », « Romains 8 : 1-11 »',
    }),
    defineField({
      name: 'summary',
      title: "Texte d'accompagnement / résumé court",
      type: 'object',
      group: 'express',
      description:
        "Texte d'accompagnement affiché sur les cartes vidéo et directement sous le lecteur.",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'text',
          rows: 4,
          validation: (rule) =>
            rule.required().error('Le résumé français est requis.'),
        }),
        defineField({
          name: 'en',
          title: 'Anglais (en-CA, optionnel)',
          type: 'text',
          rows: 4,
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'body',
      title: "Notes détaillées et plan de l'étude (optionnel)",
      type: 'object',
      group: 'structured',
      description:
        'Plan détaillé, points clés et versets d’appui pour accompagner la vidéo.',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (fr-CA)',
          type: 'array',
          of: [defineArrayMember({ type: 'block' })],
        }),
        defineField({
          name: 'en',
          title: 'Anglais (en-CA, optionnel)',
          type: 'array',
          of: [defineArrayMember({ type: 'block' })],
        }),
      ],
    }),
    defineField({
      name: 'reflectionQuestions',
      title: 'Questions de réflexion / discussion',
      type: 'array',
      group: 'resources',
      of: [defineArrayMember({ type: 'string' })],
      description: 'Questions d’application personnelle ou d’échange en groupe.',
    }),
    defineField({
      name: 'pdfHandout',
      title: 'Support PDF téléchargeable',
      type: 'file',
      group: 'resources',
      options: {
        accept: '.pdf',
      },
      description: 'Feuille de notes ou plan de cours au format PDF.',
    }),
  ],
  orderings: [
    {
      title: 'Date (plus récente en premier)',
      name: 'dateDesc',
      by: [{ field: 'date', direction: 'desc' }],
    },
    {
      title: 'Numéro de leçon (croissant)',
      name: 'lessonNumberAsc',
      by: [
        { field: 'lessonNumber', direction: 'asc' },
        { field: 'date', direction: 'asc' },
      ],
    },
  ],
  preview: {
    select: {
      title: 'title.fr',
      date: 'date',
      teacher: 'teacher',
      videoDuration: 'videoDuration',
      seriesTitle: 'series.title.fr',
      lessonNumber: 'lessonNumber',
    },
    prepare({
      title,
      date,
      teacher,
      videoDuration,
      seriesTitle,
      lessonNumber,
    }) {
      const seriesLabel = seriesTitle
        ? lessonNumber
          ? `${seriesTitle} #${lessonNumber}`
          : seriesTitle
        : '';
      const subtitle = [seriesLabel, date, teacher, videoDuration]
        .filter(Boolean)
        .join(' • ');

      return {
        title: title || 'Leçon sans titre',
        subtitle,
      };
    },
  },
});
