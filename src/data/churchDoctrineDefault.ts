import {
  DOCTRINE_CHAPTERS_PART_1,
  type BilingualField,
  type DoctrineChapterDefault,
  type DoctrineSubsectionDefault,
} from './doctrineChaptersPart1';
import { DOCTRINE_CHAPTERS_PART_2 } from './doctrineChaptersPart2';
import { DOCTRINE_CHAPTERS_PART_3 } from './doctrineChaptersPart3';

export type {
  BilingualField,
  DoctrineChapterDefault,
  DoctrineSubsectionDefault,
};

export interface ChurchDoctrineDefaults {
  pageTitle: BilingualField;
  pageSubtitle: BilingualField;
  editionNote: BilingualField;
  chapters: DoctrineChapterDefault[];
}

export const CHURCH_DOCTRINE_DEFAULTS: ChurchDoctrineDefaults = {
  pageTitle: {
    fr: 'Notre Foi & Principes',
    en: 'Our Faith & Principles',
  },
  pageSubtitle: {
    fr: "Guide officiel de l'Église de Dieu de la Prophétie de Drummondville : cheminement d'affiliation, déclaration de foi, mission, engagements, privilèges, discipline et critères d'adhésion.",
    en: 'Official guide of the Church of God of Prophecy of Drummondville: membership affiliation journey, declaration of faith, mission, member commitments, privileges, discipline, and membership criteria.',
  },
  editionNote: {
    fr: "Comment s'affilier à l'EDPD (Cheminement d'affiliation) — Modifié Septembre 2025",
    en: 'How to Affiliate with EDPD (Membership Affiliation Guide) — Revised September 2025',
  },
  chapters: [
    ...DOCTRINE_CHAPTERS_PART_1,
    ...DOCTRINE_CHAPTERS_PART_2,
    ...DOCTRINE_CHAPTERS_PART_3,
  ],
};
