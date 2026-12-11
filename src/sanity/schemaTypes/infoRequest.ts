import { Mail } from 'lucide-react';
import { defineField, defineType } from 'sanity';

const STATUS_LABELS: Record<string, string> = {
  nouveau: 'Nouveau',
  en_cours: 'En cours',
  traite: 'Traité',
};

export const infoRequestType = defineType({
  name: 'infoRequest',
  title: "Demandes d'information",
  type: 'document',
  icon: Mail,
  fields: [
    defineField({
      name: 'fullName',
      title: 'Nom complet',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'email',
      title: 'Courriel',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'phone',
      title: 'Téléphone (optionnel)',
      type: 'string',
    }),
    defineField({
      name: 'subject',
      title: 'Sujet (optionnel)',
      type: 'string',
    }),
    defineField({
      name: 'message',
      title: 'Message',
      type: 'text',
      rows: 5,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'Statut',
      type: 'string',
      options: {
        list: [
          { title: 'Nouveau', value: 'nouveau' },
          { title: 'En cours', value: 'en_cours' },
          { title: 'Traité', value: 'traite' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'nouveau',
    }),
    defineField({
      name: 'submittedAt',
      title: 'Date de soumission',
      type: 'datetime',
    }),
  ],
  orderings: [
    {
      title: 'Plus récentes d’abord',
      name: 'submittedAtDesc',
      by: [{ field: 'submittedAt', direction: 'desc' }],
    },
  ],
  preview: {
    select: {
      fullName: 'fullName',
      email: 'email',
      status: 'status',
    },
    prepare({ fullName, email, status }) {
      const statusLabel = status ? STATUS_LABELS[status] ?? status : 'Nouveau';
      return {
        title: fullName || "Demande d'information",
        subtitle: [email, statusLabel].filter(Boolean).join(' · '),
      };
    },
  },
});
