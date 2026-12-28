import { createClient } from 'next-sanity';
import { apiVersion, dataset, projectId } from '../env';

const token =
  process.env.SANITY_API_READ_TOKEN?.trim() ||
  process.env.SANITY_API_WRITE_TOKEN?.trim();

export const client = createClient({
  projectId: projectId || 'missing-project-id',
  dataset,
  apiVersion,
  useCdn: false,
  perspective: 'published',
  token,
});
