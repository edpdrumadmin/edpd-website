import type { SchemaTypeDefinition } from 'sanity';
import { bibleStudyLessonType } from './bibleStudyLesson';
import { bibleStudySeriesType } from './bibleStudySeries';
import { songType } from './song';
import { worshipMemberType } from './worshipMember';
import { worshipPlanType } from './worshipPlan';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [
    songType,
    worshipMemberType,
    worshipPlanType,
    bibleStudySeriesType,
    bibleStudyLessonType,
  ],
};
