import type { StructureResolver } from 'sanity/structure';

export const structure: StructureResolver = (S) =>
  S.list()
    .title('EDPD — Contenu')
    .items([
      S.documentTypeListItem('worshipPlan').title("Plans d'adoration"),
      S.documentTypeListItem('song').title('Répertoire de chants'),
      S.divider(),
      ...S.documentTypeListItems().filter(
        (item) => !['worshipPlan', 'song'].includes(item.getId() ?? ''),
      ),
    ]);
