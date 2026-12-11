export type BilingualField = {
  fr: string;
  en: string;
};

export interface DoctrineSubsectionDefault {
  id: string;
  title: BilingualField;
  body: BilingualField;
}

export interface DoctrineChapterDefault {
  id: string;
  number: string;
  title: BilingualField;
  intro?: BilingualField;
  subsections: DoctrineSubsectionDefault[];
  signature?: string;
}

export const DOCTRINE_CHAPTERS_PART_1: DoctrineChapterDefault[] = [
  {
    id: 'cheminement-affiliation',
    number: '01',
    title: {
      fr: "Cheminement d'affiliation",
      en: 'Membership Affiliation Journey',
    },
    subsections: [
      {
        id: 'mot-de-bienvenue',
        title: {
          fr: 'Mot de bienvenue de l’Équipe ministérielle',
          en: 'Welcome Word from the Ministerial Team',
        },
        body: {
          fr: `L’Équipe ministérielle de l’Église de Dieu de la prophétie de Drummondville (EDPD) se réjouit énormément du fait que vous désirez obtenir la main d’association. Cette étape dument réfléchie devra vous ouvrir la voie de l’intégration du membership de l’EDPD. Plusieurs rencontres seront cédulées à cette fin en vue de vous préparer à cette noble démarche qui vous permettra de jouir pleinement des privilèges attachés au nouveau statut qui pourra vous être octroyé si jamais vous arrivez au bout de ce processus.

Veuillez être à l’heure et engagez-vous dans les lectures et dans la préparation de vos questions afin de faciliter les échanges qui porteront sur les aspects doctrinaux de l’Église de Dieu de la prophétie et sur son fonctionnement en tant qu’institution ecclésiale dans le double contexte québécois et canadien. Pour les questions éventuelles qui n’auront pas été posées lors des échanges en présentiel, il est souhaitable de contacter la personne qui dispense la formation par voie téléphonique ou par courrier électronique.

À l’issue des rencontres, différents ouvriers représentant les différents départements de l’Église vous seront présentés. Ils pourront échanger avec vous sur leurs rôles respectifs, sur votre profil et sur votre intégration éventuelle dans les activités hebdomadaires. Ce sera donc l’occasion de lier connaissance avec les représentants des différentes unités organisationnelles de l’EDPD impliquées dans la gestion stratégique, tactique et opérationnelle de l’église. Que Dieu vous bénisse abondamment et qu’il vous permette de constituer une véritable bénédiction pour notre assemblée. Qu’il nous donne également l’opportunité d’être pour vous une source de bénédiction permanente à la hauteur de vos attentes.`,
          en: `The Ministerial Team of the Church of God of Prophecy of Drummondville (EDPD) rejoices greatly in your desire to receive the right hand of fellowship. This carefully considered step is designed to open the path toward full membership integration at EDPD. Several sessions will be scheduled to prepare you for this noble journey, enabling you to enjoy fully the privileges associated with the new status that may be granted to you upon completing this process.

Please arrive on time and commit to completing the readings and preparing your questions so as to facilitate our discussions on the doctrinal foundations of the Church of God of Prophecy and its functioning as an ecclesial institution within both the Quebec and Canadian contexts. For any questions that may not have been asked during in-person sessions, we encourage you to contact the orientation instructor by phone or by email.

At the conclusion of these sessions, ministry workers representing the various departments of the Church will be introduced to you. They will discuss with you their respective roles, your background, and your potential involvement in our weekly activities. This will be an opportunity to get acquainted with the representatives of the organizational units of EDPD involved in the strategic, tactical, and operational life of the church. May God bless you abundantly and enable you to be a true blessing to our congregation, and may He likewise grant us the opportunity to be a lasting source of blessing to you.`,
        },
      },
    ],
    signature: 'Pasteurs Nikes GOIN et Samuel BAUCICAUT',
  },
  {
    id: 'declaration-de-foi',
    number: '02',
    title: {
      fr: 'Déclaration de foi',
      en: 'Declaration of Faith',
    },
    subsections: [
      {
        id: 'sainte-trinite-christ',
        title: {
          fr: 'La Sainte Trinité et Jésus-Christ',
          en: 'The Holy Trinity and Jesus Christ',
        },
        body: {
          fr: `NOUS CROYONS en la Sainte Trinité – un seul Dieu, existant éternellement en Trois Personnes : Père, Fils et Saint-Esprit. Nous croyons en un seul Dieu, le Père, créateur du ciel et de la terre, de toutes choses visibles et invisibles.

Nous croyons en un seul Seigneur, Jésus-Christ, le Fils unique de Dieu, éternellement engendré du Père. Toutes choses ont été faites par Lui et pour Lui. Il est vrai Dieu et vrai homme. Il a été conçu par la puissance du Saint-Esprit et est né de la vierge Marie. Il souffrit, mourut, fut enseveli et le troisième jour, il ressuscita des morts. Il est monté à la droite du Père, et il reviendra pour juger les vivants et les morts. Son royaume n'aura aucune fin.`,
          en: `WE BELIEVE in the Holy Trinity—one God, eternally existing in Three Persons: Father, Son, and Holy Spirit. We believe in one God, the Father, Creator of heaven and earth, of all things visible and invisible.

We believe in one Lord, Jesus Christ, the only begotten Son of God, eternally begotten of the Father. All things were made through Him and for Him. He is true God and true man. He was conceived by the power of the Holy Spirit and born of the Virgin Mary. He suffered, died, was buried, and on the third day rose from the dead. He ascended to the right hand of the Father, and He will return to judge the living and the dead. His kingdom shall have no end.`,
        },
      },
      {
        id: 'saint-esprit',
        title: {
          fr: 'Le Saint-Esprit',
          en: 'The Holy Spirit',
        },
        body: {
          fr: `Nous croyons au Saint-Esprit, Seigneur et donneur de vie, qui procède éternellement du Père. Il est Maître, Consolateur, Aide et Donneur de dons spirituels. Par lui, les œuvres salvatrices et sanctifiantes de Jésus-Christ sont appliquées à la vie des croyants. Il est la présence habilitante de Dieu dans la vie du chrétien et de l'église. Le Père a envoyé son Fils baptiser du Saint-Esprit. Parler en langues et porter le fruit de l'Esprit sont des signes du Nouveau Testament d'être rempli du Saint-Esprit.`,
          en: `We believe in the Holy Spirit, the Lord and Giver of life, who proceeds eternally from the Father. He is Teacher, Comforter, Helper, and Giver of spiritual gifts. Through Him, the saving and sanctifying works of Jesus Christ are applied to the lives of believers. He is the empowering presence of God in the life of the Christian and the Church. The Father sent His Son to baptize with the Holy Spirit. Speaking in tongues and bearing the fruit of the Spirit are New Testament signs of being filled with the Holy Spirit.`,
        },
      },
      {
        id: 'salut-guerison-bapteme-sanctification',
        title: {
          fr: 'Salut par grâce, Guérison, Baptême et Sanctification',
          en: 'Salvation by Grace, Healing, Baptism, and Sanctification',
        },
        body: {
          fr: `Nous croyons que le salut est par grâce par la foi en la mort sacrificielle de Jésus-Christ sur la croix et qu'il est mort à notre place. Les péchés du croyant sont pardonnés par l'effusion de son sang. Nous croyons que la guérison de l'esprit, du corps, de l'âme et de l'esprit est accessible au croyant par le sang de Jésus-Christ et la puissance du Saint-Esprit. Nous croyons en un seul baptême au nom du Père et du Fils et du Saint-Esprit.

Nous croyons que la grâce de Dieu apporte le pardon et la réconciliation à ceux qui se repentent, ainsi qu'une transformation dans la sainteté, leur permettant de vivre une vie semblable au Christ. La sanctification est à la fois une œuvre de grâce définie et un processus de changement permanent chez le croyant apporté par le sang de Jésus, la Parole de Dieu et la puissance habilitante du Saint-Esprit.`,
          en: `We believe that salvation is by grace through faith in the sacrificial death of Jesus Christ on the cross, and that He died in our place. The believer's sins are forgiven through the shedding of His blood. We believe that healing of mind, body, soul, and spirit is available to the believer through the blood of Jesus Christ and the power of the Holy Spirit. We believe in one baptism in the name of the Father and of the Son and of the Holy Spirit.

We believe that God's grace brings forgiveness and reconciliation to those who repent, as well as transformation in holiness, enabling them to live a Christlike life. Sanctification is both a definite work of grace and a lifelong process of change in the believer brought about by the blood of Jesus, the Word of God, and the enabling power of the Holy Spirit.`,
        },
      },
      {
        id: 'eglise-bible-nouveaux-cieux',
        title: {
          fr: 'L’Église, la Bible et les nouveaux cieux',
          en: 'The Church, the Bible, and the New Heavens and New Earth',
        },
        body: {
          fr: `Nous croyons en une église sainte et universelle, composée de tous les vrais croyants en Jésus-Christ, offrant la communion et appelant au service aux hommes et aux femmes de tous les peuples, nations, cultures et langues. Nous croyons en l'unité spirituelle et visible ultime de l'église.

Nous croyons que la Bible, à la fois l'Ancien et le Nouveau Testament, est la Parole inspirée de Dieu. La Bible est la révélation de Dieu sur lui-même et sa volonté à l'humanité, suffisante pour l'instruction du salut et de la vie chrétienne quotidienne. La Bible est la règle de foi et de pratique du chrétien.

Nous croyons que Dieu réconciliera finalement toutes choses dans le ciel et sur la terre en Christ. Par conséquent, nous attendons avec impatience de nouveaux cieux et une nouvelle terre dans laquelle la justice habite.`,
          en: `We believe in one holy, universal Church, composed of all true believers in Jesus Christ, offering fellowship and calling to service men and women of all peoples, nations, cultures, and languages. We believe in the ultimate spiritual and visible unity of the Church.

We believe that the Bible, both the Old and New Testaments, is the inspired Word of God. The Bible is God's revelation of Himself and His will to humanity, sufficient for instruction in salvation and daily Christian living. The Bible is the Christian's rule of faith and practice.

We believe that God will ultimately reconcile all things in heaven and on earth in Christ. Therefore, we eagerly await new heavens and a new earth in which righteousness dwells.`,
        },
      },
    ],
  },
  {
    id: 'croyances-et-affirmations',
    number: '03',
    title: {
      fr: 'Croyances et affirmations',
      en: 'Beliefs and Affirmations',
    },
    subsections: [
      {
        id: 'croyance-chretienne-orthodoxe',
        title: {
          fr: 'Engagement envers la croyance chrétienne orthodoxe',
          en: 'Commitment to Orthodox Christian Belief',
        },
        body: {
          fr: `L'Église de Dieu de la Prophétie est ferme dans son engagement envers la croyance chrétienne orthodoxe. Nous affirmons qu'il y a un Dieu existant éternellement en trois personnes : Père, Fils et Saint-Esprit. Nous croyons en la divinité du Christ, sa naissance virginale, sa vie sans péché, les miracles physiques qu'il a accomplis, sa mort expiatoire sur la croix, sa résurrection corporelle, son ascension à la droite du Père et son retour personnel en puissance et gloire à sa seconde venue. Nous professons que la régénération par le Saint-Esprit est essentielle pour le salut de l'humanité pécheresse.

Nous croyons que le pécheur est amené à prendre conscience de la nécessité du salut par l'œuvre convaincante du Saint-Esprit. Nous croyons que dans la sanctification par le sang du Christ, on est sanctifié. Nous affirmons le ministère actuel et actif du Saint-Esprit qui guide l'Église et par le séjour et la puissance duquel nous pouvons vivre une vie pieuse et rendre un service efficace à Dieu et aux autres.`,
          en: `The Church of God of Prophecy stands firm in its commitment to orthodox Christian belief. We affirm that there is one God eternally existing in three persons: Father, Son, and Holy Spirit. We believe in the deity of Christ, His virgin birth, His sinless life, the physical miracles He performed, His atoning death upon the cross, His bodily resurrection, His ascension to the right hand of the Father, and His personal return in power and glory at His second coming. We profess that regeneration by the Holy Spirit is essential for the salvation of sinful humanity.

We believe that the sinner is brought to an awareness of the need for salvation through the convicting work of the Holy Spirit. We believe that in sanctification by the blood of Christ, one is made holy. We affirm the present and active ministry of the Holy Spirit who guides the Church and by whose indwelling and power we are able to live a godly life and render effective service to God and to others.`,
        },
      },
      {
        id: 'unite-et-mariage',
        title: {
          fr: 'Unité des croyants et caractère sacré du mariage',
          en: 'Unity of Believers and Sacredness of Marriage',
        },
        body: {
          fr: `Nous croyons à l'unité et à l'unité ultime des croyants pour lesquelles notre Seigneur a prié, et que cela devrait être visiblement affiché « afin que le monde puisse connaître, voir et croire » la gloire de Dieu, la venue de son Fils et le grand amour qu'il a pour son peuple (Jean 17 :20-23). Nous sommes attachés au caractère sacré du lien conjugal et à l'importance de familles chrétiennes fortes et aimantes. Nous croyons que le mariage est l’union entre un homme et une femme qui, irréversiblement, maintiennent leur statut ontologique devant toi et devant la société; le mariage a été institué par Dieu en Genèse 2 :18 et les termes de cette alliance sont précisées en Genèse 2 :24.`,
          en: `We believe in the unity and ultimate unity of believers for which our Lord prayed, and that this should be visibly displayed “so that the world may know, see, and believe” the glory of God, the coming of His Son, and the great love He has for His people (John 17:20-23). We are committed to the sanctity of the marriage covenant and the importance of strong, loving Christian families. We believe that marriage is the union between one man and one woman who irreversibly maintain their created identity before God and before society; marriage was instituted by God in Genesis 2:18, and the terms of this covenant are set forth in Genesis 2:24.`,
        },
      },
    ],
  },
];
