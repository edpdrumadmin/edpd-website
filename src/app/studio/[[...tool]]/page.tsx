import type { Metadata } from 'next';
import { metadata as studioMetadata, viewport as studioViewport } from 'next-sanity/studio';
import { Studio } from './Studio';

export const metadata: Metadata = {
  ...studioMetadata,
  title: 'EDPD — Sanity Studio',
};

export const viewport = studioViewport;

export default function StudioPage() {
  return <Studio />;
}
