import { useTranslations } from 'next-intl';
import { Clock, ExternalLink, Play, PlayCircle } from 'lucide-react';
import { parseVideoUrl } from '@/lib/videoEmbed';

interface LessonVideoSectionProps {
  videoUrl: string;
  lessonTitle: string;
  videoDuration?: string | null;
}

export function LessonVideoSection({
  videoUrl,
  lessonTitle,
  videoDuration,
}: LessonVideoSectionProps) {
  const t = useTranslations('bibleStudies');
  const parsed = parseVideoUrl(videoUrl);

  if (parsed?.platform === 'youtube' && parsed.embedUrl) {
    if (parsed.isShort) {
      return (
        <section
          aria-label={t('videoHeading')}
          className="overflow-hidden rounded-3xl border border-stone-200/90 bg-slate-950 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-bold text-rose-200 ring-1 ring-rose-400/30">
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                {t('shortsBadge')}
              </span>
              {videoDuration && (
                <span className="inline-flex items-center gap-1 text-slate-300">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  {videoDuration}
                </span>
              )}
            </div>

            <a
              href={videoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-slate-300 transition hover:text-white"
            >
              <span>YouTube</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="flex justify-center bg-gradient-to-b from-slate-950 via-[#0f2544]/60 to-slate-950 px-4 py-4">
            <div className="relative aspect-[9/16] w-full max-w-[340px] overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-white/15">
              <iframe
                src={parsed.embedUrl}
                title={lessonTitle}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
          </div>
        </section>
      );
    }

    return (
      <section
        aria-label={t('videoHeading')}
        className="overflow-hidden rounded-3xl border border-stone-200/90 bg-slate-950 shadow-sm"
      >
        <div className="relative aspect-video w-full bg-black">
          <iframe
            src={parsed.embedUrl}
            title={lessonTitle}
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </section>
    );
  }

  const isFacebook = parsed?.platform === 'facebook';

  return (
    <section
      aria-labelledby="lesson-video-heading"
      className="flex flex-col gap-4 rounded-3xl border border-[#0f2544]/15 bg-gradient-to-br from-[#0f2544] via-[#153159] to-[#1b3d6d] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6"
    >
      <div className="flex items-center gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-300 text-[#0f2544] shadow-xs">
          <PlayCircle className="h-6 w-6" aria-hidden="true" />
        </span>
        <div>
          <h2 id="lesson-video-heading" className="text-base font-bold text-white">
            {t('videoHeading')}
          </h2>
          <p className="mt-0.5 text-xs text-slate-200">
            {[isFacebook ? 'Facebook Live' : lessonTitle, videoDuration]
              .filter(Boolean)
              .join(' • ')}
          </p>
        </div>
      </div>

      <a
        href={videoUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-sm font-bold text-[#0f2544] shadow-xs transition hover:bg-amber-200"
      >
        <Play className="h-4 w-4 fill-current" aria-hidden="true" />
        <span>{isFacebook ? t('watchOnFacebook') : t('watchSession')}</span>
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </section>
  );
}
