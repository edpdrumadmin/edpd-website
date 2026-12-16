import type { PortableTextBlock } from '@portabletext/types';
import type { SanityImageLike } from '@sanity/image-url';
import type { OutfitColorPreset } from '@/lib/outfitColors';

export type SongLanguage = 'FR' | 'KR' | 'EN';

export type WorshipCategory = 'adoration' | 'louange' | 'both';

export type HymnBook =
  | 'CE_FR'
  | 'CE_KR'
  | 'MJ'
  | 'VR'
  | 'HCRL'
  | 'CHOEUR'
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
  worshipCategory?: WorshipCategory | null;
  defaultKey?: string | null;
  lyrics?: string | null;
  lastSungDate?: string | null;
  lastSungLeader?: string | null;
  lastSungKey?: string | null;
  lastSungMoment?: string | null;
  timesSung?: number | null;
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

export interface HolyCommunionSongEntry {
  _key: string;
  key?: string | null;
  song?: Song | null;
}

export interface HolyCommunionSection {
  enabled?: boolean | null;
  officiant?: string | null;
  scripture?: string | null;
  items?: OrderOfServiceItem[] | null;
  songs?: HolyCommunionSongEntry[] | null;
  notes?: string | null;
}

export interface WorshipPlan {
  _id: string;
  date: string;
  slug?: string | null;
  title?: string | null;
  isPublished?: boolean | null;
  leader: string;
  choristers?: string[] | null;
  backup?: string[] | null;
  adorationKey?: string | null;
  kompaKey?: string | null;
  dressCode?: DressCode | null;
  orderOfService?: OrderOfServiceItem[] | null;
  holyCommunion?: HolyCommunionSection | null;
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

export interface SanityHeroImage extends SanityImageLike {
  asset?:
    | {
        _ref: string;
      }
    | {
        _id?: string | null;
        url?: string | null;
        mimeType?: string | null;
        extension?: string | null;
      }
    | null;
}

export type SlideVisibility = 'all' | 'desktop' | 'mobile';

export interface HomeHeroSlide {
  _key?: string;
  image?: SanityHeroImage | null;
  mobileImage?: SanityHeroImage | null;
  visibility?: SlideVisibility | string | null;
  badge?: string | null;
  title?: string | null;
  subtitle?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
}

export interface PastorsSectionData {
  photo?: SanityHeroImage | null;
  eyebrow?: string | null;
  names?: string | null;
  title?: string | null;
  bio?: string | null;
}

export type SpecialEventThemeType = 'warm' | 'nocturnal';

export interface HomeSpecialEvent {
  _key?: string;
  isActive?: boolean | null;
  replaceHeroSlider?: boolean | null;
  theme?: SpecialEventThemeType | string | null;
  badge?: string | null;
  title?: string | null;
  description?: string | null;
  scripture?: string | null;
  location?: string | null;
  image?: SanityHeroImage | null;
  startDateTime?: string | null;
  endDateTime?: string | null;
  expiresAt?: string | null;
  ctaLabel?: string | null;
  ctaHref?: string | null;
}

export interface HomePageData {
  _id?: string;
  heroSlides?: HomeHeroSlide[] | null;
  specialEvents?: HomeSpecialEvent[] | null;
  pastorsSection?: PastorsSectionData | null;
}

export interface VisitPageData {
  _id?: string;
  heroImage?: SanityHeroImage | null;
  title?: string | null;
  subtitle?: string | null;
  venueName?: string | null;
  address?: string | null;
  accessNote?: string | null;
  serviceTimes?: VisitServiceTime[] | null;
  googleMapsEmbedUrl?: string | null;
  expectations?: VisitExpectation[] | null;
}

export type ServiceFormat = 'in_person' | 'online' | 'hybrid' | 'home_prayer';

export type OnlinePlatform = 'gotomeeting' | 'zoom' | 'meet' | 'other';

export interface ServiceItem {
  _key?: string;
  title: string;
  schedule: string;
  subSchedule?: string | null;
  format: ServiceFormat;
  locationOrPlatform?: string | null;
  onlinePlatform?: OnlinePlatform | string | null;
  contactInfo?: string | null;
  meetingUrl?: string | null;
  meetingId?: string | null;
  accessCode?: string | null;
  dialInPhone?: string | null;
  iosAppUrl?: string | null;
  androidAppUrl?: string | null;
  description?: string | null;
  highlight?: boolean | null;
}

export interface ServicesPageData {
  _id?: string;
  heroImage?: SanityHeroImage | null;
  heroImages?: SanityHeroImage[] | null;
  heroTitle?: string | null;
  heroSubtitle?: string | null;
  services?: ServiceItem[] | null;
}

export interface SiteSettingsSocialLinks {
  facebook?: string | null;
  youtube?: string | null;
  instagram?: string | null;
}

export interface SiteSettingsAnnouncementBanner {
  enabled?: boolean | null;
  text?: string | null;
  linkLabel?: string | null;
  linkHref?: string | null;
}

export type LiveManualOverride = 'auto' | 'off' | (string & {});

export interface LiveServicePresetItem {
  _key?: string;
  id: string;
  title?: {
    fr?: string | null;
    en?: string | null;
  } | null;
  dayOfWeek?: number | null;
  startTime?: string | null;
  endTime?: string | null;
  fallbackDurationHours?: number | null;
  durationHours?: number | null;
  isActiveNow?: boolean | null;
}

export interface SiteSettingsLiveService {
  autoScheduleEnabled?: boolean | null;
  manualOverride?: LiveManualOverride | null;
  manualExpiresAt?: string | null;
  presets?: LiveServicePresetItem[] | null;
  meetingUrl?: string | null;
  meetingId?: string | null;
  phoneNumber?: string | null;
  _updatedAt?: string | null;
}

export interface SiteSettingsData {
  _id?: string;
  churchName?: string | null;
  shortTagline?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  phone?: string | null;
  email?: string | null;
  sundayServiceTime?: string | null;
  sundaySchedule?: string | null;
  parkingNote?: string | null;
  socialLinks?: SiteSettingsSocialLinks | null;
  announcementBanner?: SiteSettingsAnnouncementBanner | null;
  liveService?: SiteSettingsLiveService | null;
}

export interface ProgramScheduleItem {
  _key?: string;
  startTime?: string | null;
  endTime?: string | null;
  timeRange?: string | null;
  role: string;
  person?: string | null;
  notes?: string | null;
}

export interface SundayProgram {
  _id: string;
  serviceDate: string;
  isPublished?: boolean | null;
  yearTheme?: string | null;
  subject?: string | null;
  readingText?: string | null;
  baseText?: string | null;
  preacher?: string | null;
  announcements?: string | null;
  serviceSchedule?: ProgramScheduleItem[] | null;
  includeCommunion?: boolean | null;
  communionSchedule?: ProgramScheduleItem[] | null;
}

export interface SundayProgramSummary {
  _id: string;
  serviceDate: string;
  subject?: string | null;
  preacher?: string | null;
  includeCommunion?: boolean | null;
}

export type CardDonationProvider = 'zeffy' | 'stripe' | 'tithely' | 'custom';

export interface DonationPageData {
  _id?: string;
  title?: string | null;
  subtitle?: string | null;
  bibleVerse?: string | null;
  interacEnabled?: boolean | null;
  interacEmail?: string | null;
  interacInstructions?: string | null;
  localProjectEnabled?: boolean | null;
  localProjectTitle?: string | null;
  localProjectDescription?: string | null;
  localProjectPaypalUrl?: string | null;
  localProjectPaypalLabel?: string | null;
  localProjectInteracMemo?: string | null;
  buildingProjectEnabled?: boolean | null;
  buildingProjectTitle?: string | null;
  buildingProjectDescription?: string | null;
  buildingInteracMemo?: string | null;
  buildingGoalAmount?: number | null;
  buildingRaisedAmount?: number | null;
  showBuildingProgress?: boolean | null;
  cardDonationEnabled?: boolean | null;
  cardDonationProvider?: CardDonationProvider | string | null;
  cardDonationUrl?: string | null;
  taxReceiptNote?: string | null;
}

export interface PublicSong {
  _id: string;
  title: string;
  language: SongLanguage;
  hymnBook?: HymnBook | null;
  hymnNumber?: string | null;
  worshipCategory?: WorshipCategory | null;
  lyrics?: string | null;
  lastSungDate?: string | null;
  lastSungLeader?: string | null;
  lastSungKey?: string | null;
  lastSungMoment?: string | null;
  timesSung?: number | null;
}

export interface PublicSongEntry {
  _key?: string;
  song?: PublicSong | null;
}

export interface PublicSongBlock {
  _key: string;
  momentLabel: string;
  songs?: PublicSongEntry[] | null;
}

export interface PublicChantsPlan {
  _id: string;
  date: string;
  title?: string | null;
  songBlocks?: PublicSongBlock[] | null;
}

export interface PublicChantsArchiveItem {
  _id: string;
  date: string;
  title?: string | null;
}

export interface DoctrineSubsectionItem {
  _key?: string;
  slugId?: string | null;
  title?: string | null;
  body?: string | null;
}

export interface DoctrineChapterItem {
  _key?: string;
  slugId?: string | null;
  number?: string | null;
  title?: string | null;
  intro?: string | null;
  signature?: string | null;
  subsections?: DoctrineSubsectionItem[] | null;
}

export interface ChurchDoctrinePageData {
  _id?: string;
  pageTitle?: string | null;
  pageSubtitle?: string | null;
  editionNote?: string | null;
  chapters?: DoctrineChapterItem[] | null;
}

export interface ChurchLeaderItem {
  _key?: string;
  name: string;
  role?: string | null;
  department?: string | null;
  photo?: SanityHeroImage | null;
  bio?: string | null;
  isPastor?: boolean | null;
  order?: number | null;
}

export interface ChurchLeadershipPageData {
  _id?: string;
  title?: string | null;
  subtitle?: string | null;
  leaders?: ChurchLeaderItem[] | null;
}
