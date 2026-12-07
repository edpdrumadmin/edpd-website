import {
  PortableText,
  type PortableTextComponents,
} from '@portabletext/react';
import type { PortableTextBlock } from '@portabletext/types';

const components: PortableTextComponents = {
  block: {
    h2: ({ children }) => (
      <h2 className="mt-7 mb-3 text-xl font-bold tracking-tight text-slate-900 first:mt-0 sm:text-2xl">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="mt-6 mb-2.5 text-lg font-bold text-slate-900 first:mt-0">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 className="mt-5 mb-2 text-base font-bold text-slate-800 first:mt-0">
        {children}
      </h4>
    ),
    normal: ({ children }) => (
      <p className="mb-4 text-[15px] leading-relaxed text-slate-700 last:mb-0 sm:text-base">
        {children}
      </p>
    ),
    blockquote: ({ children }) => (
      <blockquote className="my-5 rounded-r-2xl border-l-4 border-amber-500 bg-amber-50/70 px-4 py-3 text-[15px] italic leading-relaxed text-slate-800">
        {children}
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }) => (
      <ul className="mb-4 list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-slate-700 sm:text-base">
        {children}
      </ul>
    ),
    number: ({ children }) => (
      <ol className="mb-4 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-slate-700 sm:text-base">
        {children}
      </ol>
    ),
  },
  listItem: {
    bullet: ({ children }) => <li className="pl-1">{children}</li>,
    number: ({ children }) => <li className="pl-1">{children}</li>,
  },
  marks: {
    strong: ({ children }) => (
      <strong className="font-semibold text-slate-900">{children}</strong>
    ),
    em: ({ children }) => <em className="italic">{children}</em>,
    code: ({ children }) => (
      <code className="rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[0.9em] text-slate-800">
        {children}
      </code>
    ),
    link: ({ children, value }) => {
      const href = typeof value?.href === 'string' ? value.href : '#';
      const isExternal = /^https?:\/\//i.test(href);
      return (
        <a
          href={href}
          target={isExternal ? '_blank' : undefined}
          rel={isExternal ? 'noopener noreferrer' : undefined}
          className="font-medium text-[#0f2544] underline decoration-amber-400 underline-offset-4 transition hover:text-amber-800"
        >
          {children}
        </a>
      );
    },
  },
};

export function BibleStudyPortableText({
  value,
}: {
  value: PortableTextBlock[];
}) {
  return <PortableText value={value} components={components} />;
}
