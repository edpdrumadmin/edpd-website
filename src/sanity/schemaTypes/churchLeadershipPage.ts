import { Users } from 'lucide-react';
import { defineArrayMember, defineField, defineType } from 'sanity';
import { CHURCH_LEADERSHIP_DEFAULTS } from '@/data/churchLeadershipDefault';

export const churchLeadershipPageType = defineType({
  name: 'churchLeadershipPage',
  title: 'Cadres & Direction',
  type: 'document',
  icon: Users,
  fields: [
    defineField({
      name: 'title',
      title: 'Titre de la page',
      type: 'object',
      initialValue: CHURCH_LEADERSHIP_DEFAULTS.title,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: CHURCH_LEADERSHIP_DEFAULTS.title.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: CHURCH_LEADERSHIP_DEFAULTS.title.en,
        }),
      ],
    }),
    defineField({
      name: 'subtitle',
      title: 'Sous-titre',
      type: 'object',
      initialValue: CHURCH_LEADERSHIP_DEFAULTS.subtitle,
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 3,
          initialValue: CHURCH_LEADERSHIP_DEFAULTS.subtitle.fr,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 3,
          initialValue: CHURCH_LEADERSHIP_DEFAULTS.subtitle.en,
        }),
      ],
    }),
    defineField({
      name: 'leaders',
      title: 'Pasteurs & Responsables de départements',
      type: 'array',
      description:
        "Ajoute, modifie ou réordonne les pasteurs titulaires et les responsables des départements de l'église.",
      initialValue: CHURCH_LEADERSHIP_DEFAULTS.leaders.map((item) => ({
        _type: 'leaderItem',
        name: item.name,
        role: item.role,
        department: item.department,
        bio: item.bio,
        order: item.order,
        isPastor: Boolean(item.isPastor),
      })),
      of: [
        defineArrayMember({
          name: 'leaderItem',
          title: 'Membre de la direction',
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              title: 'Nom complet ou Département',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'role',
              title: 'Rôle / Fonction',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (FR)',
                  type: 'string',
                }),
                defineField({
                  name: 'en',
                  title: 'English (EN)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'department',
              title: 'Département / Ministère',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (FR)',
                  type: 'string',
                }),
                defineField({
                  name: 'en',
                  title: 'English (EN)',
                  type: 'string',
                }),
              ],
            }),
            defineField({
              name: 'photo',
              title: 'Photo portrait (optionnel)',
              type: 'image',
              options: {
                hotspot: true,
              },
            }),
            defineField({
              name: 'bio',
              title: 'Présentation / Biographie',
              type: 'object',
              fields: [
                defineField({
                  name: 'fr',
                  title: 'Français (FR)',
                  type: 'text',
                  rows: 4,
                }),
                defineField({
                  name: 'en',
                  title: 'English (EN)',
                  type: 'text',
                  rows: 4,
                }),
              ],
            }),
            defineField({
              name: 'isPastor',
              title: 'Afficher dans la section Équipe pastorale (en tête)',
              type: 'boolean',
              initialValue: false,
            }),
            defineField({
              name: 'order',
              title: "Ordre d'affichage",
              type: 'number',
              initialValue: 10,
            }),
          ],
          preview: {
            select: {
              title: 'name',
              role: 'role.fr',
              department: 'department.fr',
              media: 'photo',
            },
            prepare({ title, role, department, media }) {
              return {
                title: title || 'Responsable',
                subtitle: [role, department].filter(Boolean).join(' · '),
                media,
              };
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Cadres & Direction',
        subtitle: 'Pasteurs titulaires et responsables de départements',
      };
    },
  },
});
