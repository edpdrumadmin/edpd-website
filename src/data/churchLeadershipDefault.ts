export interface BilingualText {
  fr: string;
  en: string;
}

export interface DefaultChurchLeader {
  id: string;
  name: string;
  role: BilingualText;
  department: BilingualText;
  bio: BilingualText;
  order: number;
  isPastor?: boolean;
}

export const CHURCH_LEADERSHIP_DEFAULTS = {
  title: {
    fr: 'Cadres & Direction',
    en: 'Leadership & Direction',
  },
  subtitle: {
    fr: "Découvrez les pasteurs titulaires et les responsables des différentes unités organisationnelles impliquées dans la gestion stratégique, tactique et opérationnelle de l'Église de Dieu de la Prophétie de Drummondville.",
    en: 'Meet the senior pastors and ministry leaders serving across the strategic, pastoral, and operational departments of the Church of God of Prophecy of Drummondville.',
  },
  leaders: [
    {
      id: 'pasteur-nikes-goin',
      name: 'Pasteur Nikes GOIN',
      role: {
        fr: 'Pasteur titulaire',
        en: 'Senior Pastor',
      },
      department: {
        fr: 'Équipe pastorale',
        en: 'Pastoral Team',
      },
      bio: {
        fr: "Engagé dans l'enseignement de la Parole, le soin pastoral et l'accompagnement spirituel des familles au sein de l'Église de Dieu de la Prophétie de Drummondville.",
        en: 'Committed to faithful teaching of the Word, pastoral care, and spiritual guidance for families at the Church of God of Prophecy of Drummondville.',
      },
      order: 1,
      isPastor: true,
    },
    {
      id: 'pasteur-samuel-baucicaut',
      name: 'Pasteur Samuel BAUCICAUT',
      role: {
        fr: 'Pasteur titulaire',
        en: 'Senior Pastor',
      },
      department: {
        fr: 'Équipe pastorale',
        en: 'Pastoral Team',
      },
      bio: {
        fr: "Dévoué à la formation des disciples, au cheminement d'affiliation et au rayonnement de l'Évangile à Drummondville et au Québec.",
        en: 'Devoted to discipleship, membership orientation, and sharing the Gospel throughout Drummondville and Quebec.',
      },
      order: 2,
      isPastor: true,
    },
    {
      id: 'dept-louange',
      name: 'Département de la Louange & Adoration',
      role: {
        fr: 'Direction musicale & chorale',
        en: 'Worship & Music Ministry',
      },
      department: {
        fr: 'Louange & Adoration',
        en: 'Praise & Worship',
      },
      bio: {
        fr: "Conduit l'assemblée dans une adoration collective conduite par le Saint-Esprit en français et en créole haïtien.",
        en: 'Leads the congregation in Spirit-led corporate worship in French and Haitian Creole.',
      },
      order: 3,
    },
    {
      id: 'dept-ecole-dimanche',
      name: "Département de l'École du dimanche & Enfants",
      role: {
        fr: 'Enseignement biblique & Culte des enfants (2–13 ans)',
        en: "Sunday School & Children's Ministry (Ages 2–13)",
      },
      department: {
        fr: 'Formation & Familles',
        en: 'Discipleship & Families',
      },
      bio: {
        fr: 'Équipe les enfants, les jeunes et les adultes dans la connaissance de la Parole de Dieu chaque dimanche dès 09h30.',
        en: 'Equips children, youth, and adults in the knowledge of God’s Word every Sunday starting at 9:30 AM.',
      },
      order: 4,
    },
    {
      id: 'dept-intercession',
      name: "Département d'Intercession & Prière",
      role: {
        fr: 'Prières hebdomadaires, jeûne & cellules',
        en: 'Weekly Prayer, Fasting & Home Cells',
      },
      department: {
        fr: 'Prière & Vie spirituelle',
        en: 'Prayer & Spiritual Life',
      },
      bio: {
        fr: "Coordonne les réunions de prière en ligne, les services de jeûne et l'intercession pour les familles et la ville.",
        en: 'Coordinates online prayer gatherings, fasting services, and intercession for families and our city.',
      },
      order: 5,
    },
    {
      id: 'dept-diaconat',
      name: "Corps diaconal & Accueil",
      role: {
        fr: 'Service fraternel, accueil & soutien pratique',
        en: 'Deacons, Hospitality & Care',
      },
      department: {
        fr: 'Diaconat & Accueil',
        en: 'Deacons & Hospitality',
      },
      bio: {
        fr: "Assure un accueil chaleureux dès l'arrivée, accompagne les besoins pratiques de l'assemblée et veille au bon ordre du culte.",
        en: 'Ensures a warm welcome upon arrival, supports practical needs across the congregation, and oversees orderly worship.',
      },
      order: 6,
    },
  ] satisfies DefaultChurchLeader[],
};
