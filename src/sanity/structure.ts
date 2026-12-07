import type { StructureResolver } from 'sanity/structure';

const MANAGED_DOCUMENT_TYPES = [
  'worshipPlan',
  'song',
  'worshipMember',
  'bibleStudySeries',
  'bibleStudyLesson',
];

export const structure: StructureResolver = (S) =>
  S.list()
    .title('EDPD — Contenu')
    .items([
      S.listItem()
        .title('Louange & Cultes')
        .id('worship-space')
        .child(
          S.list()
            .title('Louange & Cultes')
            .items([
              S.documentTypeListItem('worshipPlan').title("Plans d'adoration"),
              S.documentTypeListItem('song').title('Répertoire de chants'),
              S.documentTypeListItem('worshipMember').title(
                "Équipe de louange",
              ),
            ]),
        ),
      S.listItem()
        .title('Études bibliques')
        .id('bible-study-space')
        .child(
          S.list()
            .title('Études bibliques')
            .items([
              S.documentTypeListItem('bibleStudyLesson').title(
                "Leçons d'étude",
              ),
              S.documentTypeListItem('bibleStudySeries').title(
                'Séries bibliques',
              ),
            ]),
        ),
      S.divider(),
      ...S.documentTypeListItems().filter(
        (item) => !MANAGED_DOCUMENT_TYPES.includes(item.getId() ?? ''),
      ),
    ]);
