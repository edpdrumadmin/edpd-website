import type { SchemaTypeDefinition } from 'sanity';
import { bibleStudyLessonType } from './bibleStudyLesson';
import { bibleStudySeriesType } from './bibleStudySeries';
import { donationPageType } from './donationPage';
import { homePageType } from './homePage';
import { servicesPageType } from './servicesPage';
import { siteSettingsType } from './siteSettings';
import { songType } from './song';
import { sundayProgramType } from './sundayProgram';
import { visitPageType } from './visitPage';
import { worshipMemberType } from './worshipMember';
import { worshipPlanType } from './worshipPlan';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    songType,
    worshipMemberType,
    worshipPlanType,
    bibleStudySeriesType,
    bibleStudyLessonType,
    homePageType,
    visitPageType,
    servicesPageType,
    donationPageType,
    siteSettingsType,
    sundayProgramType,
  ],
};
