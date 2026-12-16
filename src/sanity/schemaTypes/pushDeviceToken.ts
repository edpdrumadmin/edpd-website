import { Smartphone } from 'lucide-react';
import { defineField, defineType } from 'sanity';

export const pushDeviceTokenType = defineType({
  name: 'pushDeviceToken',
  title: 'Appareils mobiles (Push)',
  type: 'document',
  icon: Smartphone,
  fields: [
    defineField({
      name: 'token',
      title: 'Jeton Expo Push',
      type: 'string',
      description: 'Jeton unique Expo, ex. ExponentPushToken[...]',
      validation: (rule) =>
        rule
          .required()
          .custom((value) => {
            if (typeof value !== 'string') return 'Le jeton est requis.';
            if (
              !value.startsWith('ExponentPushToken[') &&
              !value.startsWith('ExpoPushToken[')
            ) {
              return 'Le jeton doit commencer par ExponentPushToken[ ou ExpoPushToken[';
            }
            return true;
          }),
    }),
    defineField({
      name: 'platform',
      title: 'Plateforme',
      type: 'string',
      options: {
        list: [
          { title: 'iOS', value: 'ios' },
          { title: 'Android', value: 'android' },
        ],
        layout: 'radio',
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'active',
      title: 'Actif',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'lastSeenAt',
      title: 'Dernière activité',
      type: 'datetime',
    }),
  ],
  preview: {
    select: {
      token: 'token',
      platform: 'platform',
      active: 'active',
      lastSeenAt: 'lastSeenAt',
    },
    prepare({ token, platform, active, lastSeenAt }) {
      const platformLabel =
        platform === 'ios'
          ? 'iOS'
          : platform === 'android'
            ? 'Android'
            : 'Mobile';
      const shortToken =
        typeof token === 'string' && token.length > 34
          ? `${token.slice(0, 26)}…${token.slice(-6)}`
          : token || 'Jeton inconnu';
      const statusLabel = active === false ? 'Inactif' : 'Actif';
      const dateLabel =
        typeof lastSeenAt === 'string' && lastSeenAt
          ? lastSeenAt.slice(0, 10)
          : '';

      return {
        title: `${platformLabel} · ${shortToken}`,
        subtitle: [statusLabel, dateLabel].filter(Boolean).join(' • '),
      };
    },
  },
});
