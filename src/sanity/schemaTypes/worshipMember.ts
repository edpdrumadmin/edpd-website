import { defineArrayMember, defineField, defineType } from 'sanity';

const ROLE_LABELS: Record<string, string> = {
  leader: 'Dirigeant',
  chorister: 'Choriste / Backup',
};

export const worshipMemberType = defineType({
  name: 'worshipMember',
  title: "Équipe de louange",
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Nom complet',
      type: 'string',
      description: 'Ex. « Fr Garbi », « Sr Dieuvanie »',
      validation: (rule) =>
        rule.required().error('Le nom complet du membre est requis.'),
    }),
    defineField({
      name: 'roles',
      title: "Rôles dans l'équipe",
      type: 'array',
      of: [defineArrayMember({ type: 'string' })],
      options: {
        list: [
          { title: 'Dirigeant (Leader)', value: 'leader' },
          { title: 'Choriste / Backup', value: 'chorister' },
        ],
      },
      validation: (rule) =>
        rule
          .required()
          .min(1)
          .error('Sélectionne au moins un rôle pour ce membre.'),
    }),
    defineField({
      name: 'active',
      title: 'Membre actif',
      type: 'boolean',
      initialValue: true,
      description:
        'Décoche pour retirer temporairement ce membre des listes de sélection.',
    }),
  ],
  orderings: [
    {
      title: 'Nom (A → Z)',
      name: 'nameAsc',
      by: [{ field: 'name', direction: 'asc' }],
    },
  ],
  preview: {
    select: {
      name: 'name',
      roles: 'roles',
      active: 'active',
    },
    prepare({ name, roles, active }) {
      const formattedRoles = Array.isArray(roles)
        ? roles.map((role) => ROLE_LABELS[role] ?? role).join(' • ')
        : '';
      const statusSuffix = active === false ? ' (Inactif)' : '';

      return {
        title: `${name || 'Membre sans nom'}${statusSuffix}`,
        subtitle: formattedRoles || 'Aucun rôle défini',
      };
    },
  },
});
