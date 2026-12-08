import type { PortableTextBlock } from '@portabletext/types';
import type { SanityImageLike } from '@sanity/image-url';
import type { OutfitColorPreset } from '@/lib/outfitColors';

export type SongLanguage = 'FR' | 'KR' | 'EN';

export type HymnBook =
  | 'CEF'
  | 'CEK'
  | 'MJF'
  | 'MJC'
  | 'RN-C'
  | 'R-NF'
  | 'R-NC'
  | 'LVRF'
  | 'LVRC'
  | 'OR'
  | 'HCARL'
  | 'EDE'
  | 'Libre'
  | (string & {});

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

export type BibleStudySeriesStatus = 'ongoing' | 'completed';

export interface BibleStudySeries {
  _id: string;
  slug: string;
  title: string;
  description?: string | null;
  coverImage?: SanityImageLike | null;
  status: BibleStudySeriesStatus;
  lessonCount: number;
  isFallbackToFr: boolean;
}

export interface BibleStudySeriesSummary {
  _id: string;
  slug: string;
  title: string;
  status: BibleStudySeriesStatus;
}

export interface BibleStudyLessonListItem {
  _id: string;
  slug: string;
  title: string;
  date: string;
  teacher?: string | null;
  lessonNumber?: number | null;
  videoUrl?: string | null;
  videoDuration?: string | null;
  mainScriptures?: string[] | null;
  summary: string;
  hasPdf: boolean;
  hasVideo: boolean;
  isFallbackToFr: boolean;
  series?: BibleStudySeriesSummary | null;
}

export interface BibleStudyLessonNavLink {
  _id: string;
  slug: string;
  title: string;
  lessonNumber?: number | null;
  date: string;
}

export interface BibleStudyLessonDetail extends BibleStudyLessonListItem {
  body?: PortableTextBlock[] | null;
  reflectionQuestions?: string[] | null;
  pdfUrl?: string | null;
  pdfFilename?: string | null;
  prevLesson?: BibleStudyLessonNavLink | null;
  nextLesson?: BibleStudyLessonNavLink | null;
}

export interface VisitServiceTime {
  _key?: string;
  day: string;
  time: string;
  label: string;
}

export interface VisitExpectation {
  _key?: string;
  title: string;
  description: string;
}

export interface VisitPageData {
  _id?: string;
  heroImage?: SanityImageLike | null;
  title?: string | null;
  subtitle?: string | null;
  venueName?: string | null;
  address?: string | null;
  accessNote?: string | null;
  serviceTimes?: VisitServiceTime[] | null;
  googleMapsEmbedUrl?: string | null;
  expectations?: VisitExpectation[] | null;
}

export type ServiceFormat = 'in_person' | 'online' | 'hybrid';

export interface ServiceItem {
  _key?: string;
  title: string;
  schedule: string;
  subSchedule?: string | null;
  format: ServiceFormat;
  locationOrPlatform?: string | null;
  meetingUrl?: string | null;
  description?: string | null;
  highlight?: boolean | null;
}

export interface ServicesPageData {
  _id?: string;
  heroImage?: SanityImageLike | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  services?: ServiceItem[] | null;
}
