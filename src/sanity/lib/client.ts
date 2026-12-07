import { createClient } from 'next-sanity';
import { apiVersion, dataset, projectId } from '../env';

const token = process.env.SANITY_API_READ_TOKEN;

export const client = createClient({
  projectId: projectId || 'missing-project-id',
  dataset,
  apiVersion,
  useCdn: !token,
  perspective: 'published',
  token,
});
