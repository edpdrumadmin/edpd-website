import type { SchemaTypeDefinition } from 'sanity';
import { affiliationSubmissionType } from './affiliationSubmission';
import { bibleStudyLessonType } from './bibleStudyLesson';
import { bibleStudySeriesType } from './bibleStudySeries';
import { churchDoctrinePageType } from './churchDoctrinePage';
import { churchLeadershipPageType } from './churchLeadershipPage';
import { contactRequestType } from './contactRequest';
import { donationPageType } from './donationPage';
import { homePageType } from './homePage';
import { infoRequestType } from './infoRequest';
import { prayerRequestType } from './prayerRequest';
import { pushDeviceTokenType } from './pushDeviceToken';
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
    churchDoctrinePageType,
    churchLeadershipPageType,
    siteSettingsType,
    sundayProgramType,
    contactRequestType,
    infoRequestType,
    prayerRequestType,
    affiliationSubmissionType,
    pushDeviceTokenType,
  ],
};
