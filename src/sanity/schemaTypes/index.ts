import type { SchemaTypeDefinition } from 'sanity';
import { songType } from './song';
import { worshipPlanType } from './worshipPlan';

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [songType, worshipPlanType],
};
