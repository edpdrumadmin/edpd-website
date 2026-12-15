import { defineField, defineType } from 'sanity';

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Paramètres du site',
  type: 'document',
  groups: [
    { name: 'general', title: 'Identité & Pied de page', default: true },
    { name: 'live', title: 'Service en direct' },
    { name: 'contact', title: 'Coordonnées & Culte' },
    { name: 'social', title: 'Réseaux sociaux' },
    { name: 'announcement', title: "Bandeau d'annonce" },
    { name: 'access', title: 'Accès Membres & Équipe' },
  ],
  fields: [
    defineField({
      name: 'churchName',
      title: "Nom de l'église",
      type: 'object',
      group: 'general',
      description:
        "Nom officiel affiché dans le pied de page et les informations pratiques (optionnel — repli automatique si vide).",
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: 'Église de Dieu de la Prophétie de Drummondville',
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: 'Church of God of Prophecy of Drummondville',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: 'Legliz Bondye Pwofesi Drummondville',
        }),
      ],
    }),
    defineField({
      name: 'shortTagline',
      title: 'Courte description (pied de page)',
      type: 'object',
      group: 'general',
      description:
        'Phrase courte affichée sous le logo dans le pied de page.',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'text',
          rows: 2,
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'text',
          rows: 2,
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'text',
          rows: 2,
        }),
      ],
    }),
    defineField({
      name: 'address',
      title: 'Adresse complète',
      type: 'string',
      group: 'contact',
      description:
        'Adresse complète de l’église à Drummondville (utilisée dans le pied de page et comme repli sur Nous visiter).',
    }),
    defineField({
      name: 'googleMapsUrl',
      title: 'Lien direct Google Maps / Itinéraire',
      type: 'url',
      group: 'contact',
      description:
        'Lien direct Google Maps (ex. https://maps.app.goo.gl/...). Si vide, un lien est généré automatiquement à partir de l’adresse.',
      validation: (rule) =>
        rule.uri({
          scheme: ['http', 'https'],
        }),
    }),
    defineField({
      name: 'phone',
      title: 'Numéro de téléphone principal',
      type: 'string',
      group: 'contact',
      description: 'Exemple : +1 (819) 555-0199',
    }),
    defineField({
      name: 'email',
      title: 'Courriel de contact',
      type: 'string',
      group: 'contact',
      description: 'Exemple : contact@edpd.ca',
    }),
    defineField({
      name: 'sundayServiceTime',
      title: "Horaire du culte du dimanche (bandeau d'accueil)",
      type: 'object',
      group: 'contact',
      description: 'Ex. Dimanche · 09h30 – 12h30',
      fields: [
        defineField({
          name: 'fr',
          title: 'Français (FR)',
          type: 'string',
          initialValue: 'Dimanche · 09h30',
        }),
        defineField({
          name: 'en',
          title: 'English (EN)',
          type: 'string',
          initialValue: 'Sunday · 9:30 AM',
        }),
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
          initialValue: 'Dimanch · 09h30',
        }),
      ],
    }),
    defineField({
      name: 'sundaySchedule',
      title: 'Horaire principal du dimanche',
      type: 'object',
      group: 'contact',
      description: 'Exemple : Dimanche • 09h30 – 12h30',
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
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'parkingNote',
      title: 'Note de stationnement',
      type: 'object',
      group: 'contact',
      description:
        'Exemple : Grand stationnement gratuit disponible directement sur place devant l’église.',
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
        defineField({
          name: 'ht',
          title: 'Kreyòl ayisyen (HT)',
          type: 'string',
        }),
      ],
    }),
    defineField({
      name: 'socialLinks',
      title: 'Réseaux sociaux',
      type: 'object',
      group: 'social',
      description:
        'Liens vers les pages officielles de l’église (les icônes n’apparaissent que pour les champs remplis).',
      fields: [
        defineField({
          name: 'facebook',
          title: 'Facebook',
          type: 'url',
          validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
        }),
        defineField({
          name: 'youtube',
          title: 'YouTube',
          type: 'url',
          validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
        }),
        defineField({
          name: 'instagram',
          title: 'Instagram',
          type: 'url',
          validation: (rule) => rule.uri({ scheme: ['http', 'https'] }),
        }),
      ],
    }),
    defineField({
      name: 'announcementBanner',
      title: "Bandeau d'annonce (en haut du site)",
      type: 'object',
      group: 'announcement',
      description:
        'Affiche un bandeau discret tout en haut du site pour un événement spécial, un changement d’horaire ou une annonce importante.',
      fields: [
        defineField({
          name: 'enabled',
          title: "Activer le bandeau d'annonce",
          type: 'boolean',
          initialValue: false,
        }),
        defineField({
          name: 'text',
          title: "Texte de l'annonce",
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
          name: 'linkLabel',
          title: 'Texte du lien (optionnel)',
          type: 'object',
          description: 'Exemple : En savoir plus / Learn more',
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
          name: 'linkHref',
          title: 'Destination du lien (optionnel)',
          type: 'string',
          description:
            'Chemin interne (ex. /nos-services ou /nous-visiter) ou URL complète (https://...).',
        }),
      ],
    }),
    defineField({
      name: 'liveAdminCode',
      title: 'Code Admin Direct (modifiable ici — distinct du code membre)',
      type: 'string',
      group: 'live',
      initialValue: 'EDPD-DIRECT',
      description:
        'Code réservé aux responsables pour piloter le bandeau EN DIRECT depuis /direct (repli sur la variable LIVE_ADMIN_CODE ou EDPD-DIRECT).',
    }),
    defineField({
      name: 'liveService',
      title: 'Service en direct (GoToMeeting)',
      type: 'object',
      group: 'live',
      description:
        "Horaire automatique hebdomadaire avec services configurables et pilotage rapide depuis /direct (arrêt automatique après la durée configurée).",
      fieldsets: [
        {
          name: 'gotomeeting',
          title: 'Paramètres GoToMeeting (déjà pré-remplis)',
          options: { collapsible: true, collapsed: true },
        },
      ],
      initialValue: {
        autoScheduleEnabled: true,
        manualOverride: 'auto',
        presets: [
          {
            _type: 'liveServicePreset',
            _key: 'fasting',
            id: 'fasting',
            title: {
              fr: 'Service de jeûne en cours',
              en: 'Fasting Service Live Now',
            },
            dayOfWeek: 6,
            startTime: '09:00',
            endTime: '12:00',
            fallbackDurationHours: 2,
            isActiveNow: false,
          },
          {
            _type: 'liveServicePreset',
            _key: 'prayer',
            id: 'prayer',
            title: {
              fr: 'Service de prière en cours',
              en: 'Prayer Service Live Now',
            },
            dayOfWeek: 1,
            startTime: '19:00',
            endTime: '21:00',
            fallbackDurationHours: 2,
            isActiveNow: false,
          },
        ],
        meetingUrl: 'https://meet.goto.com/154325517',
        meetingId: '154-325-517',
        phoneNumber: '+1 (888) 299-1889',
      },
      fields: [
        defineField({
          name: 'autoScheduleEnabled',
          title:
            'Horaire automatique hebdomadaire (suit les plages configurées ci-dessous — America/Toronto)',
          type: 'boolean',
          initialValue: true,
        }),
        defineField({
          name: 'presets',
          title: 'Services en ligne configurables',
          type: 'array',
          description:
            "Définit les plages horaires automatiques (America/Toronto) et les boutons en 1 clic sur /direct. L'arrêt manuel s'aligne automatiquement sur l'heure de fin officielle.",
          of: [
            {
              type: 'object',
              name: 'liveServicePreset',
              title: 'Service en ligne',
              fields: [
                defineField({
                  name: 'id',
                  title: 'Identifiant court (ex. fasting, prayer, bible_study)',
                  type: 'string',
                  validation: (rule) => rule.required(),
                }),
                defineField({
                  name: 'title',
                  title: 'Titre affiché sur le bandeau',
                  type: 'object',
                  fields: [
                    defineField({
                      name: 'fr',
                      title: 'Français (FR)',
                      type: 'string',
                      validation: (rule) => rule.required(),
                    }),
                    defineField({
                      name: 'en',
                      title: 'English (EN)',
                      type: 'string',
                    }),
                  ],
                }),
                defineField({
                  name: 'dayOfWeek',
                  title: 'Jour officiel (fuseau America/Toronto, optionnel)',
                  type: 'number',
                  options: {
                    list: [
                      { title: 'Dimanche', value: 0 },
                      { title: 'Lundi', value: 1 },
                      { title: 'Mardi', value: 2 },
                      { title: 'Mercredi', value: 3 },
                      { title: 'Jeudi', value: 4 },
                      { title: 'Vendredi', value: 5 },
                      { title: 'Samedi', value: 6 },
                    ],
                  },
                }),
                defineField({
                  name: 'startTime',
                  title: 'Heure de début officielle (HH:mm — ex. 09:00)',
                  type: 'string',
                  validation: (rule) =>
                    rule.custom((val) => {
                      if (!val) return true;
                      return /^([01]?\d|2[0-3]):[0-5]\d$/.test(val.trim())
                        ? true
                        : 'Format attendu : HH:mm (ex. 09:00 ou 19:00)';
                    }),
                }),
                defineField({
                  name: 'endTime',
                  title: 'Heure de fin officielle (HH:mm — ex. 12:00)',
                  type: 'string',
                  validation: (rule) =>
                    rule.custom((val) => {
                      if (!val) return true;
                      return /^([01]?\d|2[0-3]):[0-5]\d$/.test(val.trim())
                        ? true
                        : 'Format attendu : HH:mm (ex. 12:00 ou 21:00)';
                    }),
                }),
                defineField({
                  name: 'fallbackDurationHours',
                  title:
                    'Durée de secours (heures — si lancé hors plage officielle)',
                  type: 'number',
                  initialValue: 2,
                  validation: (rule) => rule.min(0.5).max(24),
                }),
                defineField({
                  name: 'isActiveNow',
                  title:
                    "Activer maintenant depuis Sanity Studio (s'éteint automatiquement à l'heure de fin ou après la durée de secours)",
                  type: 'boolean',
                  initialValue: false,
                }),
              ],
              preview: {
                select: {
                  titleFr: 'title.fr',
                  titleEn: 'title.en',
                  id: 'id',
                  dayOfWeek: 'dayOfWeek',
                  startTime: 'startTime',
                  endTime: 'endTime',
                  fallbackDurationHours: 'fallbackDurationHours',
                  isActiveNow: 'isActiveNow',
                },
                prepare({
                  titleFr,
                  titleEn,
                  id,
                  dayOfWeek,
                  startTime,
                  endTime,
                  fallbackDurationHours,
                  isActiveNow,
                }) {
                  const days = [
                    'Dimanche',
                    'Lundi',
                    'Mardi',
                    'Mercredi',
                    'Jeudi',
                    'Vendredi',
                    'Samedi',
                  ];
                  const dayLabel =
                    typeof dayOfWeek === 'number' && days[dayOfWeek]
                      ? days[dayOfWeek]
                      : null;
                  const windowLabel =
                    startTime && endTime ? `${startTime}–${endTime}` : null;
                  const scheduleSummary = [dayLabel, windowLabel]
                    .filter(Boolean)
                    .join(' ');
                  const hours = fallbackDurationHours ?? 2;
                  return {
                    title: titleFr || titleEn || id || 'Service en ligne',
                    subtitle: `${scheduleSummary || id || ''} · secours ${hours} h${isActiveNow ? ' · ACTIF' : ''}`,
                  };
                },
              },
            },
          ],
        }),
        defineField({
          name: 'manualOverride',
          title: 'État manuel (piloté par /direct)',
          type: 'string',
          initialValue: 'auto',
          description:
            "Piloté automatiquement par /direct : 'auto', 'off', ou l'identifiant d'un service configuré (ex. fasting, prayer).",
        }),
        defineField({
          name: 'manualExpiresAt',
          title: "Expiration automatique de l'action manuelle",
          type: 'datetime',
          description:
            "Renseigné automatiquement par /direct selon la durée du service (ou 2 heures pour un arrêt). Une fois dépassé, le mode automatique reprend.",
        }),
        defineField({
          name: 'meetingUrl',
          title:
            "Lien direct GoToMeeting (ouvre l'application ou le navigateur web)",
          type: 'url',
          fieldset: 'gotomeeting',
          initialValue: 'https://meet.goto.com/154325517',
          validation: (rule) =>
            rule.uri({
              scheme: ['http', 'https'],
            }),
        }),
        defineField({
          name: 'meetingId',
          title: 'Numéro de réunion (ID)',
          type: 'string',
          fieldset: 'gotomeeting',
          initialValue: '154-325-517',
        }),
        defineField({
          name: 'phoneNumber',
          title: "Numéro d'appel téléphonique",
          type: 'string',
          fieldset: 'gotomeeting',
          initialValue: '+1 (888) 299-1889',
        }),
      ],
    }),
    defineField({
      name: 'memberAccessCode',
      title: "Code d'accès espace Culte (Membres)",
      type: 'string',
      group: 'access',
      description:
        "Code partagé aux membres pour déverrouiller le Plan d'adoration et le Programme du dimanche. Défaut : EDPD2026 ou variable MEMBER_ACCESS_CODE.",
    }),
    defineField({
      name: 'staffAccessCodes',
      title: "Codes d'accès équipe & administration (/admin)",
      type: 'array',
      group: 'access',
      description:
        "Attribuez un code dédié et un niveau de privilège à chaque équipe pour accéder à la console /admin. Le champ liveAdminCode reste également accepté comme accès complet (admin).",
      of: [
        {
          type: 'object',
          name: 'staffAccessCodeItem',
          title: "Code d'accès équipe",
          fields: [
            defineField({
              name: 'label',
              title: 'Libellé / Équipe',
              type: 'string',
              description:
                'Ex. « Équipe Technique / Direct », « Responsable Louange », « Secrétariat / Pasteur »',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'code',
              title: "Code d'accès dédié",
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'role',
              title: 'Niveau de privilège (Rôle)',
              type: 'string',
              initialValue: 'live_operator',
              options: {
                layout: 'radio',
                list: [
                  {
                    title: 'Technique & Direct (live_operator)',
                    value: 'live_operator',
                  },
                  {
                    title: 'Louange & Chants (worship_leader)',
                    value: 'worship_leader',
                  },
                  {
                    title:
                      'Accès complet : Direct + Louange + Programme + Gestion des accès (admin)',
                    value: 'admin',
                  },
                ],
              },
              validation: (rule) => rule.required(),
            }),
          ],
          preview: {
            select: {
              label: 'label',
              role: 'role',
            },
            prepare({ label, role }) {
              const roleLabels: Record<string, string> = {
                live_operator: 'Technique & Direct',
                worship_leader: 'Louange & Chants',
                admin: 'Accès complet (Admin)',
              };
              return {
                title: label || 'Code équipe sans libellé',
                subtitle: roleLabels[role as string] || role || 'Rôle non défini',
              };
            },
          },
        },
      ],
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Paramètres du site',
        subtitle: 'Coordonnées, réseaux sociaux & bandeau d’annonce',
      };
    },
  },
});
