import { ClipboardCheck } from 'lucide-react';
import { defineField, defineType } from 'sanity';

const STATUS_LABELS: Record<string, string> = {
  pending: 'En attente de révision',
  in_orientation: 'En cheminement / formation',
  approved: 'Approuvée (Membre)',
  declined: 'Refusée / Reportée',
};

export const affiliationSubmissionType = defineType({
  name: 'affiliationSubmission',
  title: "Demandes d'affiliation",
  type: 'document',
  icon: ClipboardCheck,
  groups: [
    { name: 'personal', title: 'Renseignements personnels', default: true },
    { name: 'background', title: 'Parcours chrétien' },
    { name: 'commitment', title: 'Engagement & Signature' },
    { name: 'pastoral', title: 'Administration pastorale' },
  ],
  fields: [
    /* 1. Renseignements personnels */
    defineField({
      name: 'lastName',
      title: 'Nom',
      type: 'string',
      group: 'personal',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'firstName',
      title: 'Prénom',
      type: 'string',
      group: 'personal',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'sex',
      title: 'Sexe',
      type: 'string',
      group: 'personal',
    }),
    defineField({
      name: 'birthDate',
      title: 'Date de naissance',
      type: 'string',
      group: 'personal',
    }),
    defineField({
      name: 'birthPlace',
      title: 'Lieu de naissance',
      type: 'string',
      group: 'personal',
    }),
    defineField({
      name: 'currentAddress',
      title: 'Adresse civique actuelle',
      type: 'string',
      group: 'personal',
    }),
    defineField({
      name: 'email',
      title: 'Adresse courriel',
      type: 'string',
      group: 'personal',
    }),
    defineField({
      name: 'phone',
      title: 'Numéro de téléphone',
      type: 'string',
      group: 'personal',
    }),
    defineField({
      name: 'referenceInfo',
      title: 'Nom et téléphone d’une référence',
      type: 'string',
      group: 'personal',
    }),
    defineField({
      name: 'maritalStatus',
      title: 'Statut matrimonial',
      type: 'string',
      group: 'personal',
    }),

    /* 2. Parcours chrétien & Église précédente */
    defineField({
      name: 'baptismDate',
      title: 'Date du baptême',
      type: 'string',
      group: 'background',
    }),
    defineField({
      name: 'baptismPlace',
      title: 'Lieu / Église du baptême',
      type: 'string',
      group: 'background',
    }),
    defineField({
      name: 'lastChurch',
      title: 'Dernière église fréquentée',
      type: 'string',
      group: 'background',
    }),
    defineField({
      name: 'lastPastorName',
      title: 'Nom du pasteur de cette église',
      type: 'string',
      group: 'background',
    }),
    defineField({
      name: 'lastPastorPhone',
      title: 'Téléphone du pasteur',
      type: 'string',
      group: 'background',
    }),
    defineField({
      name: 'hadMinistry',
      title: 'Exerçait un ministère ?',
      type: 'boolean',
      group: 'background',
      initialValue: false,
    }),
    defineField({
      name: 'ministryName',
      title: 'Ministère exercé',
      type: 'string',
      group: 'background',
    }),
    defineField({
      name: 'lastRole',
      title: 'Dernière fonction occupée',
      type: 'string',
      group: 'background',
    }),

    /* 3. Engagement & Signature */
    defineField({
      name: 'salvationDate',
      title: "Date d'acceptation de Jésus-Christ comme Sauveur et Seigneur",
      type: 'string',
      group: 'commitment',
    }),
    defineField({
      name: 'membershipCourseInstructor',
      title: 'Cours pour devenir membre suivi avec',
      type: 'string',
      group: 'commitment',
    }),
    defineField({
      name: 'commitmentAccepted',
      title: 'Déclaration d’engagement (Hébreux 13:17) acceptée',
      type: 'boolean',
      group: 'commitment',
      initialValue: true,
    }),
    defineField({
      name: 'electronicSignature',
      title: 'Signature électronique du (de la) candidat(e)',
      type: 'string',
      group: 'commitment',
    }),
    defineField({
      name: 'signatureDate',
      title: 'Date de signature',
      type: 'string',
      group: 'commitment',
    }),
    defineField({
      name: 'locale',
      title: 'Langue du formulaire',
      type: 'string',
      group: 'commitment',
    }),
    defineField({
      name: 'submittedAt',
      title: 'Date de soumission',
      type: 'datetime',
      group: 'commitment',
    }),

    /* 4. Section Administration Pastorale */
    defineField({
      name: 'status',
      title: 'Statut de la demande',
      type: 'string',
      group: 'pastoral',
      options: {
        list: [
          { title: 'En attente de révision', value: 'pending' },
          { title: 'En cheminement / formation', value: 'in_orientation' },
          { title: 'Approuvée (Membre)', value: 'approved' },
          { title: 'Refusée / Reportée', value: 'declined' },
        ],
        layout: 'radio',
      },
      initialValue: 'pending',
    }),
    defineField({
      name: 'reviewedBy',
      title: 'Vu et sanctionné par',
      type: 'string',
      group: 'pastoral',
    }),
    defineField({
      name: 'seniorPastorSignature',
      title: 'Signature du pasteur titulaire',
      type: 'string',
      group: 'pastoral',
    }),
    defineField({
      name: 'reviewDate',
      title: 'Date de sanction / décision',
      type: 'date',
      group: 'pastoral',
    }),
    defineField({
      name: 'refusalReason',
      title: 'Motif(s) en cas de refus',
      type: 'text',
      rows: 3,
      group: 'pastoral',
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
      firstName: 'firstName',
      lastName: 'lastName',
      status: 'status',
      email: 'email',
    },
    prepare({ firstName, lastName, status, email }) {
      const fullName = [firstName, lastName].filter(Boolean).join(' ');
      const statusLabel = status ? STATUS_LABELS[status] ?? status : '';
      return {
        title: fullName || "Demande d'affiliation",
        subtitle: [statusLabel, email].filter(Boolean).join(' · '),
      };
    },
  },
});
