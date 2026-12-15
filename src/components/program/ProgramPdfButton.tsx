'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Download, Loader2, Printer } from 'lucide-react';
import type { ProgramScheduleItem, SundayProgram } from '@/sanity/lib/types';
import {
  buildProgramPdfFilename,
  formatProgramDateOfficialUpper,
} from './programDates';

interface ProgramPdfButtonProps {
  program: SundayProgram;
}

const CHURCH_OFFICIAL_TITLE =
  'ÉGLISE DE DIEU DE LA PROPHÉTIE DE DRUMMONDVILLE';

export function ProgramPdfButton({ program }: ProgramPdfButtonProps) {
  const t = useTranslations('program');
  const [isGenerating, setIsGenerating] = useState(false);

  async function handleDownloadPdf() {
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'letter',
      });

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 18;
      const contentWidth = pageWidth - marginX * 2;
      const bottomLimit = pageHeight - 18;

      const serviceItems = (program.serviceSchedule ?? []).filter((item) =>
        Boolean(item?.role?.trim()),
      );
      const communionItems = program.includeCommunion
        ? (program.communionSchedule ?? []).filter((item) =>
            Boolean(item?.role?.trim()),
          )
        : [];

      const totalItems = serviceItems.length + communionItems.length;
      const isDense = totalItems >= 11;
      const isVeryDense = totalItems >= 15;

      const bodyFontSize = isVeryDense ? 9 : isDense ? 9.5 : 10.5;
      const notesFontSize = isVeryDense ? 8 : isDense ? 8.5 : 9;
      const lineHeight = isVeryDense ? 4.2 : isDense ? 4.5 : 5;
      const itemGap = isVeryDense ? 1.8 : isDense ? 2.4 : 3.2;

      /* Top Brand Accent Bar */
      doc.setFillColor(49, 46, 129); // #312E81
      doc.rect(0, 0, pageWidth, 3.5, 'F');

      let y = 16;

      /* Centered Official Church Title */
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13.5);
      doc.setTextColor(30, 27, 75); // #1E1B4B
      doc.text(CHURCH_OFFICIAL_TITLE, pageWidth / 2, y, { align: 'center' });

      y += 4;
      doc.setDrawColor(49, 46, 129);
      doc.setLineWidth(0.5);
      doc.line(marginX + 18, y, pageWidth - marginX - 18, y);

      /* Centered Bold Sunday Date */
      y += 7;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11.5);
      doc.setTextColor(15, 23, 42); // #0F172A
      doc.text(
        formatProgramDateOfficialUpper(program.serviceDate),
        pageWidth / 2,
        y,
        { align: 'center' },
      );

      /* Official Summary Box */
      const metaRows: Array<{ label: string; value: string }> = [
        {
          label: "THÈME DE L'ANNÉE :",
          value: program.yearTheme?.trim() || '',
        },
        {
          label: 'SUJET :',
          value: program.subject?.trim() || '',
        },
        {
          label: 'TEXTE DE LECTURE BIBLIQUE :',
          value: program.readingText?.trim() || '',
        },
        {
          label: 'TEXTE DE BASE :',
          value: program.baseText?.trim() || '',
        },
        {
          label: 'MESSAGER :',
          value: program.preacher?.trim() || '',
        },
      ].filter((row) => Boolean(row.value));

      if (metaRows.length > 0) {
        y += 6;
        const boxPadX = 5;
        const boxPadY = 4.5;
        const metaFontSize = isVeryDense ? 8.8 : 9.5;
        const metaLineHeight = isVeryDense ? 4.3 : 4.7;
        const metaRowGap = isVeryDense ? 1.4 : 1.8;

        doc.setFontSize(metaFontSize);
        const preparedRows = metaRows.map((row) => {
          doc.setFont('helvetica', 'bold');
          const labelWidth = doc.getTextWidth(`${row.label} `);
          const valueMaxWidth = Math.max(
            40,
            contentWidth - boxPadX * 2 - labelWidth,
          );
          doc.setFont('helvetica', 'normal');
          const wrapped = doc.splitTextToSize(row.value, valueMaxWidth) as string[];
          return { ...row, labelWidth, wrapped };
        });

        const totalBoxHeight =
          boxPadY * 2 +
          preparedRows.reduce(
            (sum, row, idx) =>
              sum +
              row.wrapped.length * metaLineHeight +
              (idx < preparedRows.length - 1 ? metaRowGap : 0),
            0,
          ) -
          1.2;

        doc.setFillColor(248, 250, 252); // #F8FAFC
        doc.setDrawColor(203, 213, 225); // #CBD5E1
        doc.setLineWidth(0.3);
        doc.roundedRect(marginX, y, contentWidth, totalBoxHeight, 2, 2, 'FD');

        let boxY = y + boxPadY + 3.2;
        for (const row of preparedRows) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(metaFontSize);
          doc.setTextColor(49, 46, 129);
          doc.text(row.label, marginX + boxPadX, boxY);

          doc.setFont('helvetica', 'normal');
          doc.setTextColor(15, 23, 42);
          row.wrapped.forEach((line, lineIdx) => {
            doc.text(
              line,
              marginX + boxPadX + row.labelWidth,
              boxY + lineIdx * metaLineHeight,
            );
          });

          boxY += row.wrapped.length * metaLineHeight + metaRowGap;
        }

        y += totalBoxHeight + (isVeryDense ? 5 : 7);
      } else {
        y += 8;
      }

      const ensureSpace = (neededMm: number) => {
        if (y + neededMm > bottomLimit) {
          doc.addPage();
          y = 18;
        }
      };

      const renderScheduleSection = (
        heading: string,
        items: ProgramScheduleItem[],
        accentRgb: [number, number, number],
      ) => {
        if (items.length === 0) return;

        ensureSpace(14);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(isVeryDense ? 10.5 : 11.5);
        doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        doc.text(heading, marginX, y);

        y += 2;
        doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
        doc.setLineWidth(0.4);
        doc.line(marginX, y, pageWidth - marginX, y);
        y += isVeryDense ? 5 : 6;

        for (const item of items) {
          const timePrefix = item.timeRange?.trim()
            ? `(${item.timeRange.trim()}) `
            : '';
          const roleLabel = item.role.trim();
          const personName = item.person?.trim() || '';
          const notesText = item.notes?.trim() || '';

          const leadText = personName
            ? `${timePrefix}${roleLabel} : `
            : `${timePrefix}${roleLabel}`;

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(bodyFontSize);
          const bulletIndent = 4.5;
          const leadWidth = doc.getTextWidth(leadText);
          const availableWidth = contentWidth - bulletIndent;

          let personLines: string[] = [];
          let leadLines: string[] = [leadText];
          let personOnSameLine = false;

          if (personName) {
            if (leadWidth < availableWidth * 0.62) {
              personOnSameLine = true;
              doc.setFont('helvetica', 'normal');
              personLines = doc.splitTextToSize(
                personName,
                availableWidth - leadWidth,
              ) as string[];
            } else {
              leadLines = doc.splitTextToSize(
                `${leadText}${personName}`,
                availableWidth,
              ) as string[];
            }
          } else {
            leadLines = doc.splitTextToSize(leadText, availableWidth) as string[];
          }

          let notesLines: string[] = [];
          if (notesText) {
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(notesFontSize);
            notesLines = doc.splitTextToSize(
              notesText,
              availableWidth - 2,
            ) as string[];
          }

          const estimatedLines = personOnSameLine
            ? Math.max(1, personLines.length)
            : leadLines.length;
          const blockHeight =
            estimatedLines * lineHeight +
            (notesLines.length > 0 ? notesLines.length * (lineHeight - 0.5) + 0.8 : 0) +
            itemGap;

          ensureSpace(blockHeight);

          /* Bullet dot */
          doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
          doc.circle(marginX + 1.4, y - 1.1, 0.85, 'F');

          if (personOnSameLine) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(bodyFontSize);
            doc.setTextColor(15, 23, 42);
            doc.text(leadText, marginX + bulletIndent, y);

            doc.setFont('helvetica', 'normal');
            doc.setTextColor(30, 41, 59);
            personLines.forEach((line, idx) => {
              doc.text(
                line,
                marginX + bulletIndent + (idx === 0 ? leadWidth : 0),
                y + idx * lineHeight,
              );
            });
            y += Math.max(1, personLines.length) * lineHeight;
          } else {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(bodyFontSize);
            doc.setTextColor(15, 23, 42);
            leadLines.forEach((line, idx) => {
              doc.text(line, marginX + bulletIndent, y + idx * lineHeight);
            });
            y += leadLines.length * lineHeight;
          }

          if (notesLines.length > 0) {
            doc.setFont('helvetica', 'italic');
            doc.setFontSize(notesFontSize);
            doc.setTextColor(71, 85, 105); // #475569
            notesLines.forEach((line, idx) => {
              doc.text(
                line,
                marginX + bulletIndent + 1.5,
                y + idx * (lineHeight - 0.5),
              );
            });
            y += notesLines.length * (lineHeight - 0.5) + 0.6;
          }

          y += itemGap;
        }
      };

      renderScheduleSection(
        'Horaire du service',
        serviceItems,
        [49, 46, 129], // Indigo royal
      );

      if (communionItems.length > 0) {
        y += isVeryDense ? 2.5 : 4;
        renderScheduleSection(
          'Sainte-Cène',
          communionItems,
          [159, 18, 57], // Bordeaux sacré
        );
      }

      const announcementsText = program.announcements?.trim();
      if (announcementsText) {
        y += isVeryDense ? 2.5 : 4;
        ensureSpace(16);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(isVeryDense ? 10 : 11);
        doc.setTextColor(180, 83, 9); // Amber-700
        doc.text('Annonces de la semaine', marginX, y);
        y += 2;
        doc.setDrawColor(180, 83, 9);
        doc.setLineWidth(0.35);
        doc.line(marginX, y, pageWidth - marginX, y);
        y += 5;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(notesFontSize + 0.5);
        doc.setTextColor(30, 41, 59);
        const announcementLines = doc.splitTextToSize(
          announcementsText,
          contentWidth,
        ) as string[];
        for (const line of announcementLines) {
          ensureSpace(lineHeight);
          doc.text(line, marginX, y);
          y += lineHeight - 0.3;
        }
      }

      /* Subtle Footer on Every Page */
      const totalPages = doc.getNumberOfPages();
      for (let pageNum = 1; pageNum <= totalPages; pageNum += 1) {
        doc.setPage(pageNum);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text(
          'Église de Dieu de la Prophétie de Drummondville • COGOP Canada',
          pageWidth / 2,
          pageHeight - 8.5,
          { align: 'center' },
        );
      }

      doc.save(buildProgramPdfFilename(program.serviceDate));
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 print:hidden">
      <button
        type="button"
        onClick={handleDownloadPdf}
        disabled={isGenerating}
        className="btn-brand-primary cursor-pointer px-5 py-2.5 text-sm disabled:cursor-wait disabled:opacity-75"
      >
        {isGenerating ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{isGenerating ? t('generatingPdf') : t('downloadPdf')}</span>
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="btn-brand-secondary cursor-pointer px-4 py-2.5 text-sm"
      >
        <Printer className="h-4 w-4 shrink-0 text-[#312E81]" aria-hidden="true" />
        <span>{t('print')}</span>
      </button>
    </div>
  );
}
