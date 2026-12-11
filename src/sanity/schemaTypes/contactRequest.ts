import { Inbox } from 'lucide-react';
import { defineField, defineType } from 'sanity';

const TYPE_LABELS: Record<string, string> = {
  info: "Demande d'information",
  member_access: "Demande d'accès membre",
};

const STATUS_LABELS: Record<string, string> = {
  new: 'Nouvelle',
  handled: 'Traitée',
};

export const contactRequestType = defineType({
  name: 'contactRequest',
  title: 'Demandes & Contacts',
  type: 'document',
  icon: Inbox,
  fields: [
    defineField({
      name: 'requestType',
      title: 'Type de demande',
      type: 'string',
      options: {
        list: [
          { title: "Demande d'information", value: 'info' },
          { title: "Demande d'accès membre (Espace Culte)", value: 'member_access' },
        ],
        layout: 'radio',
      },
      initialValue: 'info',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'status',
      title: 'Statut',
      type: 'string',
      options: {
        list: [
          { title: 'Nouvelle', value: 'new' },
          { title: 'Traitée', value: 'handled' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'new',
    }),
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
      name: 'ministry',
      title: 'Ministère / Équipe (optionnel)',
      type: 'string',
      hidden: ({ document }) => document?.requestType !== 'member_access',
    }),
    defineField({
      name: 'message',
      title: 'Message',
      type: 'text',
      rows: 5,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'locale',
      title: 'Langue du visiteur',
      type: 'string',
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
      requestType: 'requestType',
      status: 'status',
      email: 'email',
    },
    prepare({ fullName, requestType, status, email }) {
      const typeLabel = requestType
        ? TYPE_LABELS[requestType] ?? requestType
        : '';
      const statusLabel = status ? STATUS_LABELS[status] ?? status : '';
      return {
        title: fullName || 'Demande sans nom',
        subtitle: [statusLabel, typeLabel, email].filter(Boolean).join(' · '),
      };
    },
  },
});
