import type { OutfitColorPreset } from '@/lib/outfitColors';

export type SongLanguage = 'FR' | 'KR' | 'EN';

export type HymnBook = 'C.E' | 'Libre';

export interface Song {
  _id: string;
  title: string;
  language: SongLanguage;
  hymnBook?: HymnBook | null;
  hymnNumber?: string | null;
  defaultKey?: string | null;
  lyrics?: string | null;
}

export interface SongBlockEntry {
  _key: string;
  customKey?: string | null;
  song?: Song | null;
}

export interface SongBlock {
  _key: string;
  _type: 'songBlock';
  momentLabel: string;
  blockKey?: string | null;
  songs?: SongBlockEntry[] | null;
}

export type LiturgyBlockType =
  | 'invocation'
  | 'scripture'
  | 'communion_scripture'
  | 'sermon'
  | 'other';

export type BibleVersion =
  | 'LSG'
  | 'NEG'
  | 'S21'
  | 'BDS'
  | 'NIV'
  | 'KJV'
  | 'ESV'
  | 'NLT'
  | 'HTB'
  | 'Autre';

export interface LiturgyBlock {
  _key: string;
  _type: 'liturgyBlock';
  type: LiturgyBlockType;
  person?: string | null;
  scriptureReference?: string | null;
  bibleVersion?: BibleVersion | string | null;
  customBibleVersion?: string | null;
  scriptureText?: string | null;
}

export type OrderOfServiceItem = SongBlock | LiturgyBlock;

export interface DressCodeColor {
  _key: string;
  preset?: OutfitColorPreset | string | null;
  customName?: string | null;
  customHex?: string | null;
}

export interface DressCode {
  isFreeChoice?: boolean | null;
  colors?: DressCodeColor[] | null;
  variantNote?: string | null;
}

export interface WorshipPlan {
  _id: string;
  date: string;
  slug?: string | null;
  title?: string | null;
  leader: string;
  choristers?: string[] | null;
  backup?: string[] | null;
  adorationKey?: string | null;
  kompaKey?: string | null;
  dressCode?: DressCode | null;
  orderOfService?: OrderOfServiceItem[] | null;
}

export interface WorshipPlanArchiveItem {
  _id: string;
  date: string;
  slug?: string | null;
  title?: string | null;
  leader?: string | null;
}
