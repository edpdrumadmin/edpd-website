import { Heart } from 'lucide-react';
import { defineField, defineType } from 'sanity';

const STATUS_LABELS: Record<string, string> = {
  a_prier: 'À prier',
  pris_en_charge: 'Pris en charge',
  exauce: 'Exaucé',
};

export const prayerRequestType = defineType({
  name: 'prayerRequest',
  title: 'Demandes de prière',
  type: 'document',
  icon: Heart,
  fields: [
    defineField({
      name: 'fullName',
      title: 'Nom complet (ou « Anonyme »)',
      type: 'string',
      initialValue: 'Anonyme',
    }),
    defineField({
      name: 'email',
      title: 'Courriel (optionnel)',
      type: 'string',
    }),
    defineField({
      name: 'phone',
      title: 'Téléphone (optionnel)',
      type: 'string',
    }),
    defineField({
      name: 'isConfidential',
      title: 'Confidentiel — équipe pastorale uniquement',
      type: 'boolean',
      initialValue: false,
      description:
        "Cochez lorsque cette intention de prière est strictement réservée à l'équipe pastorale.",
    }),
    defineField({
      name: 'prayerTopic',
      title: 'Sujet / Intention de prière',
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
          { title: 'À prier', value: 'a_prier' },
          { title: 'Pris en charge', value: 'pris_en_charge' },
          { title: 'Exaucé', value: 'exauce' },
        ],
        layout: 'radio',
        direction: 'horizontal',
      },
      initialValue: 'a_prier',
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
      isConfidential: 'isConfidential',
      submittedAt: 'submittedAt',
      status: 'status',
    },
    prepare({ fullName, isConfidential, submittedAt, status }) {
      const displayName = fullName?.trim() || 'Anonyme';
      const confidentialPrefix = isConfidential ? '[Confidentiel] ' : '';
      const dateLabel = submittedAt ? String(submittedAt).slice(0, 10) : '';
      const statusLabel = status ? STATUS_LABELS[status] ?? status : '';

      return {
        title: `${confidentialPrefix}${displayName}`,
        subtitle: [dateLabel, statusLabel].filter(Boolean).join(' · '),
      };
    },
  },
});
