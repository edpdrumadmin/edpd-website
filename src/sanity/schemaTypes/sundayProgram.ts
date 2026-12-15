import { CalendarCheck } from 'lucide-react';
import { defineArrayMember, defineField, defineType } from 'sanity';

function createScheduleItemMember() {
  return defineArrayMember({
    type: 'object',
    name: 'scheduleItem',
    title: 'Étape du programme',
    fields: [
      defineField({
        name: 'startTime',
        title: 'Heure de début (HH:MM)',
        type: 'string',
        description: 'Format 24 h (ex. 09:30)',
      }),
      defineField({
        name: 'endTime',
        title: 'Heure de fin (HH:MM)',
        type: 'string',
        description: 'Format 24 h (ex. 10:30)',
      }),
      defineField({
        name: 'timeRange',
        title: 'Créneau horaire',
        type: 'string',
        description: 'Exemple : 9h30-10h30, 10h30-10h40, 11h15-12h15',
      }),
      defineField({
        name: 'role',
        title: 'Étape / Rôle',
        type: 'string',
        description:
          "Exemple : École du dimanche, Introduction, Dirigeante, Prière d'invocation, Lecture, Offrandes, Annonces et Visiteurs, Présentation du messager, Messager",
        validation: (rule) => rule.required(),
      }),
      defineField({
        name: 'person',
        title: 'Intervenant(e)',
        type: 'string',
        description: 'Exemple : Diacre Raphaël EXENT',
      }),
      defineField({
        name: 'notes',
        title: 'Passage biblique, chants ou précisions (optionnel)',
        type: 'string',
        description: 'Versets, chants spéciaux ou notes pratiques.',
      }),
    ],
    preview: {
      select: {
        timeRange: 'timeRange',
        role: 'role',
        person: 'person',
        notes: 'notes',
      },
      prepare({ timeRange, role, person, notes }) {
        const prefix = timeRange ? `(${timeRange}) ` : '';
        const title = `${prefix}${role || 'Étape sans titre'}`;
        const subtitle = [person, notes].filter(Boolean).join(' — ');
        return {
          title,
          subtitle: subtitle || undefined,
        };
      },
    },
  });
}

export const sundayProgramType = defineType({
  name: 'sundayProgram',
  title: 'Programme du dimanche',
  type: 'document',
  icon: CalendarCheck,
  orderings: [
    {
      title: 'Date la plus récente',
      name: 'serviceDateDesc',
      by: [{ field: 'serviceDate', direction: 'desc' }],
    },
    {
      title: 'Date la plus ancienne',
      name: 'serviceDateAsc',
      by: [{ field: 'serviceDate', direction: 'asc' }],
    },
  ],
  fields: [
    defineField({
      name: 'serviceDate',
      title: 'Date du dimanche',
      type: 'date',
      options: {
        dateFormat: 'YYYY-MM-DD',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'isPublished',
      title: 'Publié sur le site',
      type: 'boolean',
      initialValue: true,
      description:
        'Actif : visible sur /programme et export PDF. Désactivé : conservé en brouillon dans /admin.',
    }),
    defineField({
      name: 'yearTheme',
      title: "Thème de l'année",
      type: 'string',
      initialValue:
        'UNE ANNÉE DE SEMENCE POUR UNE ÉTERNITÉ DE MOISSON, Galates 6: 9',
    }),
    defineField({
      name: 'subject',
      title: 'Sujet du dimanche',
      type: 'string',
      description: 'Thème ou titre du message du dimanche.',
    }),
    defineField({
      name: 'readingText',
      title: 'Texte de lecture biblique',
      type: 'string',
      description: 'Exemple : Deutéronome 8: 1-20',
    }),
    defineField({
      name: 'baseText',
      title: 'Texte de base',
      type: 'string',
      description: 'Exemple : Deutéronome 8: 17-18',
    }),
    defineField({
      name: 'preacher',
      title: 'Messager',
      type: 'string',
      description: 'Exemple : Pasteur Nikes GOIN',
    }),
    defineField({
      name: 'announcements',
      title: 'Annonces de la semaine (optionnel)',
      type: 'text',
      rows: 4,
      description:
        'Annonces importantes de la semaine affichées dans le programme et le PDF.',
    }),
    defineField({
      name: 'serviceSchedule',
      title: 'Horaire du service',
      type: 'array',
      description:
        "Ajoutez et réordonnez les étapes chronologiques du culte (École du dimanche, Introduction, Dirigeante, Prière d'invocation, Lecture, Offrandes, Messager, etc.).",
      of: [createScheduleItemMember()],
    }),
    defineField({
      name: 'includeCommunion',
      title: 'Inclure la section Sainte-Cène',
      type: 'boolean',
      initialValue: false,
      description:
        'Activez cette option les dimanches de Sainte-Cène pour afficher son horaire dédié sur la page et dans le PDF.',
    }),
    defineField({
      name: 'communionSchedule',
      title: 'Horaire de la Sainte-Cène',
      type: 'array',
      hidden: ({ document }) => !document?.includeCommunion,
      description: 'Étapes et intervenant(e)s pour la célébration de la Sainte-Cène.',
      of: [createScheduleItemMember()],
    }),
  ],
  preview: {
    select: {
      serviceDate: 'serviceDate',
      subject: 'subject',
      preacher: 'preacher',
      includeCommunion: 'includeCommunion',
      isPublished: 'isPublished',
    },
    prepare({
      serviceDate,
      subject,
      preacher,
      includeCommunion,
      isPublished,
    }) {
      const formattedDate = serviceDate
        ? new Intl.DateTimeFormat('fr-CA', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          }).format(new Date(`${serviceDate}T12:00:00Z`))
        : 'Date non définie';
      const draftPrefix = isPublished === false ? '[Brouillon] ' : '';
      const title = `${draftPrefix}Dimanche ${formattedDate}${includeCommunion ? ' • Sainte-Cène' : ''}`;
      const subtitle = [subject, preacher].filter(Boolean).join(' — ');
      return {
        title,
        subtitle: subtitle || 'Programme du dimanche',
      };
    },
  },
});
