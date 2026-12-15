import { createElement } from 'react';
import { defineArrayMember, defineField, defineType } from 'sanity';
import {
  HEX_COLOR_PATTERN,
  OUTFIT_COLORS,
  resolveOutfitColor,
} from '../../lib/outfitColors';

const LITURGY_TYPE_LABELS: Record<string, string> = {
  invocation: "Prière d'invocation",
  scripture: 'Lecture biblique',
  communion_scripture: 'Lecture Sainte-Cène',
  sermon: 'Message / Prédication',
  other: 'Autre moment',
};

export const worshipPlanType = defineType({
  name: 'worshipPlan',
  title: "Plan d'adoration",
  type: 'document',
  groups: [
    { name: 'general', title: 'Informations du culte', default: true },
    { name: 'team', title: 'Équipe & Tonalités' },
    { name: 'service', title: 'Déroulement du culte' },
  ],
  fields: [
    defineField({
      name: 'date',
      title: 'Date du dimanche',
      type: 'date',
      group: 'general',
      options: {
        dateFormat: 'YYYY-MM-DD',
      },
      validation: (rule) => rule.required().error('La date du culte est requise.'),
    }),
    defineField({
      name: 'slug',
      title: 'Identifiant URL (Slug)',
      type: 'slug',
      group: 'general',
      description: 'Clique sur « Generate » pour créer automatiquement le slug à partir de la date.',
      options: {
        source: 'date',
        maxLength: 32,
      },
      validation: (rule) => rule.required().error('Le slug généré depuis la date est requis.'),
    }),
    defineField({
      name: 'title',
      title: 'Titre du plan',
      type: 'string',
      group: 'general',
      description: "Ex. « Plan d'adoration - 06 Décembre 2026 »",
    }),
    defineField({
      name: 'isPublished',
      title: 'Publié sur le site',
      type: 'boolean',
      group: 'general',
      initialValue: true,
      description:
        'Actif : visible sur /plan-adoration et /chants. Désactivé : conservé en brouillon dans /admin.',
    }),
    defineField({
      name: 'leader',
      title: 'Leader de louange',
      type: 'reference',
      group: 'team',
      to: [{ type: 'worshipMember' }],
      options: {
        filter: '"leader" in roles && active != false',
      },
      description: 'Conducteur de louange principal (filtré sur les dirigeants actifs).',
      validation: (rule) =>
        rule.required().error('Sélectionne le leader de louange.'),
    }),
    defineField({
      name: 'choristers',
      title: 'Choristes',
      type: 'array',
      group: 'team',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{ type: 'worshipMember' }],
          options: {
            filter: '"chorister" in roles && active != false',
          },
        }),
      ],
      description: 'Liste des choristes désignés pour ce dimanche.',
    }),
    defineField({
      name: 'backup',
      title: 'Backup',
      type: 'array',
      group: 'team',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{ type: 'worshipMember' }],
          options: {
            filter: '"chorister" in roles && active != false',
          },
        }),
      ],
      description: 'Liste des voix de soutien (Backup).',
    }),
    defineField({
      name: 'adorationKey',
      title: 'Tonalité globale Adoration',
      type: 'string',
      group: 'team',
      description: 'Ex. « E », « G », « Bb »',
    }),
    defineField({
      name: 'kompaKey',
      title: 'Tonalité globale Kompa',
      type: 'string',
      group: 'team',
      description: 'Ex. « C », « F », « G »',
    }),
    defineField({
      name: 'dressCode',
      title: "Tenue de l'équipe",
      type: 'object',
      group: 'team',
      description:
        'Mode « Couleur au choix » ou sélection de 1 à 3 couleurs + précision optionnelle.',
      fields: [
        defineField({
          name: 'isFreeChoice',
          title: 'Couleur au choix (pas de couleur imposée)',
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'colors',
          title: 'Couleurs de la tenue',
          type: 'array',
          description: 'Sélectionne de 1 à 3 couleurs maximum.',
          hidden: ({ parent }) => Boolean(parent?.isFreeChoice),
          validation: (rule) =>
            rule.max(3).error('Tu peux sélectionner au maximum 3 couleurs.'),
          of: [
            defineArrayMember({
              name: 'outfitColor',
              title: 'Couleur',
              type: 'object',
              fields: [
                defineField({
                  name: 'preset',
                  title: 'Couleur prédéfinie',
                  type: 'string',
                  options: {
                    list: OUTFIT_COLORS.map((color) => ({
                      title: `${color.labelFr} / ${color.labelEn}`,
                      value: color.value,
                    })),
                  },
                  validation: (rule) =>
                    rule.required().error('Choisis une couleur dans la liste.'),
                }),
                defineField({
                  name: 'customName',
                  title: 'Nom de la couleur personnalisée',
                  type: 'string',
                  description: 'Ex. « Vert menthe », « Terracotta »',
                  hidden: ({ parent }) => parent?.preset !== 'autre',
                  validation: (rule) =>
                    rule.custom((value, context) => {
                      const parent = context.parent as
                        | { preset?: string }
                        | undefined;
                      if (parent?.preset === 'autre' && !value?.trim()) {
                        return 'Indique le nom de la couleur personnalisée.';
                      }
                      return true;
                    }),
                }),
                defineField({
                  name: 'customHex',
                  title: 'Code couleur hexadécimal',
                  type: 'string',
                  description: 'Ex. « #10B981 »',
                  hidden: ({ parent }) => parent?.preset !== 'autre',
                  validation: (rule) =>
                    rule.custom((value, context) => {
                      const parent = context.parent as
                        | { preset?: string }
                        | undefined;
                      if (parent?.preset !== 'autre') {
                        return true;
                      }
                      if (!value?.trim()) {
                        return 'Indique un code hexadécimal (ex. #10B981).';
                      }
                      if (!HEX_COLOR_PATTERN.test(value.trim())) {
                        return 'Format invalide. Utilise un code hexadécimal comme #10B981.';
                      }
                      return true;
                    }),
                }),
              ],
              preview: {
                select: {
                  preset: 'preset',
                  customName: 'customName',
                  customHex: 'customHex',
                },
                prepare({ preset, customName, customHex }) {
                  const resolved = resolveOutfitColor(
                    { preset, customName, customHex },
                    'fr',
                  );
                  const hex = resolved?.hex ?? '#94A3B8';

                  return {
                    title: resolved?.label ?? 'Couleur non sélectionnée',
                    subtitle: hex.toUpperCase(),
                    media: createElement('span', {
                      style: {
                        display: 'inline-block',
                        width: '100%',
                        height: '100%',
                        borderRadius: '9999px',
                        backgroundColor: hex,
                        border: '1px solid #cbd5e1',
                        boxSizing: 'border-box',
                      },
                    }),
                  };
                },
              },
            }),
          ],
        }),
        defineField({
          name: 'variantNote',
          title: 'Variante ou précision (optionnel)',
          type: 'string',
          description: 'Ex. « Haut blanc, bas noir, touche rouge »',
        }),
      ],
    }),
    defineField({
      name: 'orderOfService',
      title: 'Déroulement du culte',
      type: 'array',
      group: 'service',
      description: 'Timeline chronologique alternant blocs de chants et étapes liturgiques.',
      of: [
        defineArrayMember({
          name: 'songBlock',
          title: 'Bloc de chants',
          type: 'object',
          fields: [
            defineField({
              name: 'momentLabel',
              title: 'Intitulé du moment',
              type: 'string',
              description:
                'Ex. « 01 - Adoration », « 02 - Adoration », « 03 - Louange (Offrande) », « 04 - Sainte-Cène »',
              validation: (rule) =>
                rule.required().error("L'intitulé du moment est requis."),
            }),
            defineField({
              name: 'blockKey',
              title: 'Tonalité du bloc (optionnel)',
              type: 'string',
              description: 'Renseigne uniquement si différente de la tonalité globale.',
            }),
            defineField({
              name: 'songs',
              title: 'Chants',
              type: 'array',
              of: [
                defineArrayMember({
                  name: 'songEntry',
                  title: 'Chant',
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'song',
                      title: 'Chant du répertoire',
                      type: 'reference',
                      to: [{ type: 'song' }],
                      validation: (rule) =>
                        rule.required().error('Sélectionne un chant dans le répertoire.'),
                    }),
                    defineField({
                      name: 'customKey',
                      title: 'Tonalité ponctuelle (optionnel)',
                      type: 'string',
                      description:
                        'Remplace la tonalité habituelle du chant uniquement pour ce dimanche.',
                    }),
                  ],
                  preview: {
                    select: {
                      title: 'song.title',
                      language: 'song.language',
                      hymnBook: 'song.hymnBook',
                      hymnNumber: 'song.hymnNumber',
                      defaultKey: 'song.defaultKey',
                      customKey: 'customKey',
                    },
                    prepare({
                      title,
                      hymnBook,
                      hymnNumber,
                      defaultKey,
                      customKey,
                    }) {
                      const key = customKey || defaultKey;
                      const ref =
                        hymnBook &&
                        hymnBook !== 'Libre' &&
                        hymnBook !== 'CHOEUR' &&
                        hymnNumber
                          ? `${hymnNumber} ${hymnBook}`
                          : hymnBook || '';
                      const subtitle = [ref, key ? `Ton : ${key}` : '']
                        .filter(Boolean)
                        .join(' • ');

                      return {
                        title: title || 'Chant non sélectionné',
                        subtitle,
                      };
                    },
                  },
                }),
              ],
              validation: (rule) =>
                rule.min(1).error('Ajoute au moins un chant dans ce bloc.'),
            }),
          ],
          preview: {
            select: {
              momentLabel: 'momentLabel',
              blockKey: 'blockKey',
              songs: 'songs',
            },
            prepare({ momentLabel, blockKey, songs }) {
              const count = Array.isArray(songs) ? songs.length : 0;
              const countLabel =
                count > 1 ? `${count} chants` : `${count} chant`;
              const subtitle = [countLabel, blockKey ? `Ton : ${blockKey}` : '']
                .filter(Boolean)
                .join(' • ');

              return {
                title: momentLabel || 'Bloc de chants',
                subtitle,
              };
            },
          },
        }),
        defineArrayMember({
          name: 'liturgyBlock',
          title: 'Étape liturgique',
          type: 'object',
          fields: [
            defineField({
              name: 'type',
              title: "Type d'étape",
              type: 'string',
              options: {
                list: [
                  { title: "Prière d'invocation", value: 'invocation' },
                  { title: 'Lecture biblique', value: 'scripture' },
                  { title: 'Lecture Sainte-Cène', value: 'communion_scripture' },
                  { title: 'Message / Prédication', value: 'sermon' },
                  { title: 'Autre moment / Annonces', value: 'other' },
                ],
              },
              initialValue: 'invocation',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'person',
              title: 'Intervenant',
              type: 'string',
              description:
                'Ex. « Diacre Raphaël EXTENT », « Sr Widnie AMERICAIN », « Pasteur Niber GOIN »',
            }),
            defineField({
              name: 'scriptureReference',
              title: 'Référence biblique (optionnel)',
              type: 'string',
              description: 'Ex. « Deutéronome 8 : 10-20 », « 1 Cor 11 : 17-34 »',
            }),
            defineField({
              name: 'bibleVersion',
              title: 'Version de la Bible',
              type: 'string',
              options: {
                list: [
                  { title: 'Louis Segond 1910 - LSG', value: 'LSG' },
                  { title: 'Nouvelle Édition de Genève - NEG', value: 'NEG' },
                  { title: 'Segond 21 - S21', value: 'S21' },
                  { title: 'Bible du Semeur - BDS', value: 'BDS' },
                  { title: 'New International Version - NIV', value: 'NIV' },
                  { title: 'King James Version - KJV', value: 'KJV' },
                  { title: 'English Standard Version - ESV', value: 'ESV' },
                  { title: 'New Living Translation - NLT', value: 'NLT' },
                  { title: 'Bib Kreyòl - HTB', value: 'HTB' },
                  { title: 'Autre version', value: 'Autre' },
                ],
              },
            }),
            defineField({
              name: 'customBibleVersion',
              title: 'Préciser la version',
              type: 'string',
              description: 'Ex. « PDV », « NBS », « AMP »',
              hidden: ({ parent }) => parent?.bibleVersion !== 'Autre',
              validation: (rule) =>
                rule.custom((value, context) => {
                  const parent = context.parent as
                    | { bibleVersion?: string }
                    | undefined;
                  if (parent?.bibleVersion === 'Autre' && !value?.trim()) {
                    return 'Indique le nom ou sigle de la version biblique.';
                  }
                  return true;
                }),
            }),
            defineField({
              name: 'scriptureText',
              title: 'Texte du passage biblique',
              type: 'text',
              rows: 10,
              description:
                'Coller ici le texte complet pour permettre la lecture directe sans ouvrir la Bible',
            }),
          ],
          preview: {
            select: {
              type: 'type',
              person: 'person',
              scriptureReference: 'scriptureReference',
              bibleVersion: 'bibleVersion',
              customBibleVersion: 'customBibleVersion',
            },
            prepare({
              type,
              person,
              scriptureReference,
              bibleVersion,
              customBibleVersion,
            }) {
              const label = type
                ? LITURGY_TYPE_LABELS[type] ?? type
                : 'Étape liturgique';
              const version =
                bibleVersion === 'Autre' ? customBibleVersion : bibleVersion;
              const scripturePart = [
                scriptureReference,
                version ? `(${version})` : '',
              ]
                .filter(Boolean)
                .join(' ');
              const subtitle = [person, scripturePart]
                .filter(Boolean)
                .join(' — ');

              return {
                title: label,
                subtitle,
              };
            },
          },
        }),
      ],
    }),
    defineField({
      name: 'holyCommunion',
      title: 'Sainte-Cène (optionnel)',
      type: 'object',
      group: 'service',
      description:
        'Section dédiée à la Sainte-Cène (officiant, lecture biblique, chants et notes liturgiques).',
      fields: [
        defineField({
          name: 'enabled',
          title: 'Inclure la Sainte-Cène dans ce plan',
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'officiant',
          title: 'Officiant / Pasteur',
          type: 'string',
          description: 'Ex. « Pasteur Nikes GOIN »',
          hidden: ({ parent }) => !parent?.enabled,
        }),
        defineField({
          name: 'scripture',
          title: 'Lecture biblique',
          type: 'string',
          description: 'Ex. « 1 Corinthiens 11 : 23-26 »',
          hidden: ({ parent }) => !parent?.enabled,
        }),
        defineField({
          name: 'items',
          title: 'Déroulement de la Sainte-Cène (Blocs liturgiques & Chants)',
          type: 'array',
          description:
            'Alternez librement blocs liturgiques (prière, lecture, exhortation…) et blocs de chants pour la Sainte-Cène.',
          hidden: ({ parent }) => !parent?.enabled,
          of: [
            defineArrayMember({
              name: 'songBlock',
              title: 'Bloc de chants',
              type: 'object',
              fields: [
                defineField({
                  name: 'momentLabel',
                  title: 'Intitulé du moment',
                  type: 'string',
                  initialValue: 'Sainte-Cène',
                }),
                defineField({
                  name: 'blockKey',
                  title: 'Tonalité du bloc (optionnel)',
                  type: 'string',
                }),
                defineField({
                  name: 'songs',
                  title: 'Chants',
                  type: 'array',
                  of: [
                    defineArrayMember({
                      name: 'songEntry',
                      title: 'Chant',
                      type: 'object',
                      fields: [
                        defineField({
                          name: 'song',
                          title: 'Chant du répertoire',
                          type: 'reference',
                          to: [{ type: 'song' }],
                          validation: (rule) =>
                            rule
                              .required()
                              .error('Sélectionne un chant dans le répertoire.'),
                        }),
                        defineField({
                          name: 'customKey',
                          title: 'Tonalité (optionnel)',
                          type: 'string',
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            defineArrayMember({
              name: 'liturgyBlock',
              title: 'Étape liturgique',
              type: 'object',
              fields: [
                defineField({
                  name: 'type',
                  title: "Type d'étape",
                  type: 'string',
                  options: {
                    list: [
                      { title: "Prière d'invocation", value: 'invocation' },
                      { title: 'Lecture biblique', value: 'scripture' },
                      {
                        title: 'Lecture Sainte-Cène',
                        value: 'communion_scripture',
                      },
                      { title: 'Message / Prédication', value: 'sermon' },
                      { title: 'Autre moment / Annonces', value: 'other' },
                    ],
                  },
                  initialValue: 'communion_scripture',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'person',
                  title: 'Intervenant',
                  type: 'string',
                }),
                defineField({
                  name: 'scriptureReference',
                  title: 'Référence biblique (optionnel)',
                  type: 'string',
                }),
                defineField({
                  name: 'bibleVersion',
                  title: 'Version de la Bible',
                  type: 'string',
                  options: {
                    list: [
                      { title: 'Louis Segond 1910 - LSG', value: 'LSG' },
                      { title: 'Nouvelle Édition de Genève - NEG', value: 'NEG' },
                      { title: 'Segond 21 - S21', value: 'S21' },
                      { title: 'Bible du Semeur - BDS', value: 'BDS' },
                      { title: 'New International Version - NIV', value: 'NIV' },
                      { title: 'King James Version - KJV', value: 'KJV' },
                      { title: 'English Standard Version - ESV', value: 'ESV' },
                      { title: 'New Living Translation - NLT', value: 'NLT' },
                      { title: 'Bib Kreyòl - HTB', value: 'HTB' },
                      { title: 'Autre version', value: 'Autre' },
                    ],
                  },
                }),
                defineField({
                  name: 'customBibleVersion',
                  title: 'Préciser la version',
                  type: 'string',
                  hidden: ({ parent }) => parent?.bibleVersion !== 'Autre',
                }),
                defineField({
                  name: 'scriptureText',
                  title: 'Texte du passage biblique',
                  type: 'text',
                  rows: 8,
                }),
              ],
            }),
          ],
        }),
        defineField({
          name: 'songs',
          title: 'Chants de la Sainte-Cène (format simplifié)',
          type: 'array',
          hidden: ({ parent }) => !parent?.enabled,
          of: [
            defineArrayMember({
              name: 'communionSongEntry',
              title: 'Chant',
              type: 'object',
              fields: [
                defineField({
                  name: 'song',
                  title: 'Chant du répertoire',
                  type: 'reference',
                  to: [{ type: 'song' }],
                  validation: (rule) =>
                    rule
                      .required()
                      .error('Sélectionne un chant dans le répertoire.'),
                }),
                defineField({
                  name: 'key',
                  title: 'Tonalité (optionnel)',
                  type: 'string',
                  description:
                    'Remplace la tonalité habituelle du chant pour ce moment.',
                }),
              ],
              preview: {
                select: {
                  title: 'song.title',
                  hymnBook: 'song.hymnBook',
                  hymnNumber: 'song.hymnNumber',
                  defaultKey: 'song.defaultKey',
                  key: 'key',
                },
                prepare({ title, hymnBook, hymnNumber, defaultKey, key }) {
                  const effectiveKey = key || defaultKey;
                  const ref =
                    hymnBook &&
                    hymnBook !== 'Libre' &&
                    hymnBook !== 'CHOEUR' &&
                    hymnNumber
                      ? `${hymnNumber} ${hymnBook}`
                      : hymnBook || '';
                  const subtitle = [
                    ref,
                    effectiveKey ? `Ton : ${effectiveKey}` : '',
                  ]
                    .filter(Boolean)
                    .join(' • ');

                  return {
                    title: title || 'Chant non sélectionné',
                    subtitle,
                  };
                },
              },
            }),
          ],
        }),
        defineField({
          name: 'notes',
          title: 'Notes liturgiques (optionnel)',
          type: 'text',
          rows: 4,
          description:
            'Indications particulières pour le moment de la Sainte-Cène.',
          hidden: ({ parent }) => !parent?.enabled,
        }),
      ],
    }),
  ],
  orderings: [
    {
      title: 'Date (plus récent en premier)',
      name: 'dateDesc',
      by: [{ field: 'date', direction: 'desc' }],
    },
    {
      title: 'Date (plus ancien en premier)',
      name: 'dateAsc',
      by: [{ field: 'date', direction: 'asc' }],
    },
  ],
  preview: {
    select: {
      title: 'title',
      date: 'date',
      leaderName: 'leader.name',
      adorationKey: 'adorationKey',
      kompaKey: 'kompaKey',
      isPublished: 'isPublished',
    },
    prepare({ title, date, leaderName, adorationKey, kompaKey, isPublished }) {
      const keys = [
        adorationKey ? `Ador. ${adorationKey}` : '',
        kompaKey ? `Kompa ${kompaKey}` : '',
      ]
        .filter(Boolean)
        .join(' / ');

      const statusPrefix = isPublished === false ? '[Brouillon] ' : '';
      const subtitle = [date, leaderName, keys].filter(Boolean).join(' • ');

      return {
        title: `${statusPrefix}${title || (date ? `Plan d'adoration — ${date}` : "Plan d'adoration")}`,
        subtitle,
      };
    },
  },
});
