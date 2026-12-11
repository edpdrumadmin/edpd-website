import {
  BookMarked,
  CalendarCheck,
  ClipboardCheck,
  Heart,
  HeartHandshake,
  Inbox,
  Mail,
  Users,
} from 'lucide-react';
import type { StructureResolver } from 'sanity/structure';

const MANAGED_DOCUMENT_TYPES = [
  'worshipPlan',
  'sundayProgram',
  'song',
  'worshipMember',
  'bibleStudySeries',
  'bibleStudyLesson',
  'homePage',
  'visitPage',
  'servicesPage',
  'donationPage',
  'churchDoctrinePage',
  'churchLeadershipPage',
  'siteSettings',
  'infoRequest',
  'prayerRequest',
  'contactRequest',
  'affiliationSubmission',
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
              S.documentTypeListItem('sundayProgram')
                .title('Programmes du dimanche')
                .icon(CalendarCheck),
              S.documentTypeListItem('song').title('Répertoire de chants'),
              S.documentTypeListItem('worshipMember').title(
                'Équipe de louange',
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
      S.listItem()
        .title('Vitrine & Accueil')
        .id('pages-space')
        .child(
          S.list()
            .title('Vitrine & Accueil')
            .items([
              S.listItem()
                .title("Page d'accueil")
                .id('homePage')
                .child(
                  S.document()
                    .schemaType('homePage')
                    .documentId('homePage')
                    .title("Page d'accueil"),
                ),
              S.listItem()
                .title('Page Nos Services')
                .id('servicesPage')
                .child(
                  S.document()
                    .schemaType('servicesPage')
                    .documentId('servicesPage')
                    .title('Page Nos Services'),
                ),
              S.listItem()
                .title('Page Nous visiter')
                .id('visitPage')
                .child(
                  S.document()
                    .schemaType('visitPage')
                    .documentId('visitPage')
                    .title('Page Nous visiter'),
                ),
              S.listItem()
                .title('Page Dons')
                .id('donationPage')
                .icon(HeartHandshake)
                .child(
                  S.document()
                    .schemaType('donationPage')
                    .documentId('donationPage')
                    .title('Page Dons'),
                ),
            ]),
        ),
      S.listItem()
        .title('Notre Église')
        .id('our-church-space')
        .child(
          S.list()
            .title('Notre Église')
            .items([
              S.listItem()
                .title('Notre Foi & Principes')
                .id('churchDoctrinePage')
                .icon(BookMarked)
                .child(
                  S.document()
                    .schemaType('churchDoctrinePage')
                    .documentId('churchDoctrinePage')
                    .title('Notre Foi & Principes'),
                ),
              S.listItem()
                .title('Cadres & Direction')
                .id('churchLeadershipPage')
                .icon(Users)
                .child(
                  S.document()
                    .schemaType('churchLeadershipPage')
                    .documentId('churchLeadershipPage')
                    .title('Cadres & Direction'),
                ),
              S.documentTypeListItem('affiliationSubmission')
                .title("Demandes d'affiliation")
                .icon(ClipboardCheck),
            ]),
        ),
      S.listItem()
        .title('Contacts & Prières')
        .id('contacts-prayers-space')
        .child(
          S.list()
            .title('Contacts & Prières')
            .items([
              S.documentTypeListItem('infoRequest')
                .title("Demandes d'information")
                .icon(Mail),
              S.documentTypeListItem('prayerRequest')
                .title('Demandes de prière')
                .icon(Heart),
              S.documentTypeListItem('contactRequest')
                .title('Archives contacts (anciens)')
                .icon(Inbox),
            ]),
        ),
      S.listItem()
        .title('Paramètres du site')
        .id('siteSettings')
        .child(
          S.document()
            .schemaType('siteSettings')
            .documentId('siteSettings')
            .title('Paramètres du site'),
        ),
      S.divider(),
      ...S.documentTypeListItems().filter(
        (item) => !MANAGED_DOCUMENT_TYPES.includes(item.getId() ?? ''),
      ),
    ]);
