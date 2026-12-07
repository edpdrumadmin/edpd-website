import NextLink from 'next/link';
import { useTranslations } from 'next-intl';

export function SiteFooter() {
  const t = useTranslations('footer');
  const nav = useTranslations('nav');

  return (
    <footer className="mt-auto border-t border-stone-200/80 bg-white">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="font-semibold text-slate-800">{nav('churchFull')}</p>
          <p>
            {t('location')} • {t('affiliation')}
          </p>
        </div>
        <NextLink
          href="/studio"
          className="w-fit font-medium text-slate-500 underline-offset-4 transition hover:text-slate-900 hover:underline"
        >
          {t('studioLink')}
        </NextLink>
      </div>
    </footer>
  );
}
