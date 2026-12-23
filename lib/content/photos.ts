/**
 * Photos de la plateforme, téléchargées depuis Unsplash (licence Unsplash :
 * usage libre, y compris commercial) et servies par le site. Chaque photographe
 * est crédité sur la page /credits.
 */
export type Photo = {
  file: string;
  alt: string;
  author: string;
  /** Identifiant de la page de la photo sur unsplash.com. */
  page: string;
  /** Identifiant de l'image sur le CDN d'Unsplash. */
  source: string;
};

const photo = (file: string, alt: string, author: string, page: string, source: string): Photo => ({
  file: `/images/unsplash/${file}.jpg`,
  alt,
  author,
  page,
  source,
});

/** Visuels industriels du site de l'IPJ, rangés à part dans public/images/ipj. */
const atelier = (file: string, alt: string, author: string, page: string, source: string): Photo => ({
  ...photo(file, alt, author, page, source),
  file: `/images/ipj/${file}.jpg`,
});

export const PHOTOS = {
  // Lieux et postes de travail : aucune personne n'y figure, c'est un choix du site.
  "portable-fenetre": photo("portable-fenetre", "Un ordinateur portable qui affiche des graphiques, sur un bureau baigné de soleil", "Ngital", "laptop-with-charts-on-a-desk-by-a-sunny-window-8OYcY9CRP_0", "photo-1781246435700-afec19012b45"),
  "salle-informatique": photo("salle-informatique", "Une salle de formation lumineuse, équipée d'écrans et prête à accueillir un groupe", "RUT MIIT", "a-room-filled-with-lots-of-computer-monitors-Y6hwl3U1oiU", "photo-1643199187247-b3b6009bf0bb"),
  "salle-ecrans": photo("salle-ecrans", "Une grande salle informatique avec ses rangées de postes et son écran de projection", "RUT MIIT", "a-room-filled-with-lots-of-desks-and-computers-eWnSMfxvpF4", "photo-1643199121319-b3b5695e4acb"),
  "portable-bois": photo("portable-bois", "Un ordinateur portable ouvert sur une table en bois", "Howard Bouchevereau", "open-macbook-air-on-wooden-desk-RSCirJ70NDM", "photo-1541807084-5c52b6b3adef"),
  "bureau-notes": photo("bureau-notes", "Un ordinateur portable, un carnet, un téléphone et une tasse sur un bureau", "Daniil Komov", "laptop-notebook-phone-and-mug-on-desk-5qk-I8wqBgs", "photo-1763568258191-4095520e045b"),
  "document-ecran": photo("document-ecran", "Un texte affiché sur un ordinateur portable, à côté d'une plante et d'une tasse", "Daniil Komov", "laptop-with-code-on-screen-coffee-mug-and-plant-EEiC66E6314", "photo-1763568258498-768e67bf818e"),
  "bureau-lumiere": photo("bureau-lumiere", "Un ordinateur portable, un téléphone et un carnet sur un bureau, vus de dessus", "Jakub Żerdzicki", "laptop-phone-and-notebook-on-a-wooden-desk-Qw_WS6EFY00", "photo-1759505385072-253906776c84"),
  "bureau-soir": photo("bureau-soir", "Un bureau éclairé par une lampe, avec un ordinateur portable et des livres", "Yen Vu", "OEt8lStU-wA", "photo-1764096534686-68091ce5ab45"),
  "bureau-plantes": photo("bureau-plantes", "Un bureau moderne avec un écran, des plantes et une lumière douce", "Faizur Rehman", "modern-home-office-desk-setup-with-computer-and-plants-xqh-RlfJVx4", "photo-1762983870490-63e5ba07105b"),
  "bureau-equipe": photo("bureau-equipe", "Un bureau en bois équipé d'un écran, d'un clavier et d'une souris", "Nubelson Fernandes", "a-wooden-desk-topped-with-a-computer-monitor-and-keyboard-QNch8putqnU", "photo-1677100091694-a09a1e468a7b"),
  "bureau-livres": photo("bureau-livres", "Des livres ouverts et un ordinateur portable sur une grande table de travail", "Olena Bohovyk", "macbook-pro-dIMJWLx1YbE", "photo-1535957998253-26ae1ef29506"),
  bibliotheque: photo("bibliotheque", "Une pièce claire, avec une bibliothèque et deux bureaux devant les fenêtres", "Clay Banks", "Mb-lGau6K5U", "photo-1777896193454-8b4863264f0b"),
  "coin-etude": photo("coin-etude", "Un petit coin d'étude près d'une fenêtre, avec une chaise et une lampe", "Clay Banks", "QWaV-Wp_GkQ", "photo-1761323612470-b8de857169e1"),
  "telephone-ecouteurs": photo("telephone-ecouteurs", "Un téléphone, des écouteurs et un clavier sur une table claire", "Victor Carvalho", "an-iphone-ear-buds-and-laptop-on-a-table-AZmz_fLym5o", "photo-1653921167673-bfb01e21bc8b"),

  // Fonds numériques
  "reseau-lumineux": photo("reseau-lumineux", "Un réseau de points et de lignes bleus, comme une carte de connexions", "Conny Schneider", "xuTJZ7uD7PI", "photo-1644088379091-d574269d422f"),
  "vagues-numeriques": photo("vagues-numeriques", "Des vagues de points lumineux bleus sur fond noir", "jonakoh _", "qY-XlCf9Zs4", "photo-1757466762489-52fea38071ad"),
  "cubes-lumineux": photo("cubes-lumineux", "Des cubes et des sphères lumineuses qui flottent dans la pénombre", "Sebastian Svenson", "d2w-_1LJioQ", "photo-1622737133809-d95047b9e673"),

  // Matériel
  "poste-complet": photo("poste-complet", "Un poste informatique : unité centrale, écran, clavier et souris", "Alienware", "black-flat-screen-computer-monitor-beside-white-computer-keyboard-Hpaq-kBcYHk", "photo-1593640408182-31c70c8268f5"),
  "carte-electronique": photo("carte-electronique", "Une carte électronique vue de près, avec ses composants", "Bartosz Kwitkowski", "SJ5TmRRSM1U", "photo-1515630278258-407f66498911"),
  "memoire-vive": photo("memoire-vive", "Deux barrettes de mémoire vive", "Andrey Matveev", "orDa1I8NN6g", "photo-1676554565685-3aeb5d7ad1b7"),
  "disque-dur": photo("disque-dur", "Un disque dur ouvert, avec son plateau et son bras de lecture", "Nick", "silver-and-black-hard-disk-drive-VYfxkePredI", "photo-1601737487795-dab272f52420"),
  "disque-optique": photo("disque-optique", "Un disque optique aux reflets colorés", "Roberto Sorin", "green-blue-and-black-compact-disc-7qn9wis0Wns", "photo-1618034100983-e1d78be0dc80"),
  "cable-usb": photo("cable-usb", "Un câble USB, avec ses deux types de connecteurs", "Vishnu Mohanan", "oXOZAx_MJM4", "photo-1649959223405-f927e0fc1e05"),
  "ports-usb": photo("ports-usb", "Un boîtier avec plusieurs ports USB", "Barry A", "XxvKhAUs2PA", "photo-1760376789487-994070337c76"),
  "cle-usb": photo("cle-usb", "Une clé USB posée sur un fond clair", "charlesdeluvio", "black-usb-flash-drive-on-white-surface-JWydjixDw1M", "photo-1587145820098-23e484e69816"),
  "cle-usb-branchee": photo("cle-usb-branchee", "Une clé USB branchée sur le côté d'un ordinateur portable", "Mrs Chimpanzeee", "usb-flash-drive-plugged-into-a-silver-laptop-lZsYLHANao8", "photo-1782483645462-ded924f6dcd1"),
  souris: photo("souris", "Une souris d'ordinateur sans fil", "Oscar Ivan Esquivel Arteaga", "closeup-photo-of-gray-and-black-cordless-mouse-ZtxED1cpB1E", "photo-1527864550417-7fd91fc51a46"),
  clavier: photo("clavier", "Un clavier d'ordinateur blanc", "Olena Bohovyk", "white-corded-computer-keyboard-on-white-surface-cHlK4sZXOQo", "photo-1541140532154-b024d705b90a"),
  "clavier-souris-bureau": photo("clavier-souris-bureau", "Un clavier, un carnet et une souris sur un bureau", "Sasun Bughdaryan", "a-keyboard-notebook-pen-and-mouse-on-a-desk-OPZA9PUq_3g", "photo-1768839723684-5824a8f02cb6"),
  "clavier-lumineux": photo("clavier-lumineux", "Les touches d'un clavier d'ordinateur rétroéclairé, vues de près", "Muha Ajjan", "sL2BRR1cuvM", "photo-1585079542156-2755d9c8a094"),

  // Windows, dossiers
  "fenetres-empilees": photo("fenetres-empilees", "Trois fenêtres de couleur empilées", "Deng Xiang", "lI74I8dVNZo", "photo-1654610285929-a1b63280dd60"),
  classeurs: photo("classeurs", "Des classeurs de couleur rangés sur une étagère", "Viktor Talashuk", "05HLFQu8bFw", "photo-1544396821-4dd40b938ad3"),
  "tiroirs-archives": photo("tiroirs-archives", "Un meuble à tiroirs étiquetés pour classer des archives", "MIKE STOLL", "wKfAiJTgyK8", "photo-1768119997334-bc76e6f60e7d"),
  "pile-documents": photo("pile-documents", "Une pile de documents et de dossiers", "Alexander Grey", "tn57JI3CewI", "photo-1562240020-ce31ccb0fa7d"),

  // Internet et messagerie
  "box-internet": photo("box-internet", "Une box Internet avec ses antennes et son câble réseau", "Compare Fibre", "hXVVNB6Qctg", "photo-1606904825846-647eb07f5be2"),
  "cables-reseau": photo("cables-reseau", "Des câbles réseau reliés à des équipements informatiques", "Taylor Vick", "cable-network-M5tzZtFCOfs", "photo-1558494949-ef010cbdcc31"),
  "salle-serveurs": photo("salle-serveurs", "Une salle de serveurs informatiques", "Taylor Vick", "server-room-with-network-cabinets-aWslrFhs1w4", "photo-1564457461758-8ff96e439e83"),
  "recherche-google": photo("recherche-google", "La page d'accueil de Google affichée sur un écran", "Nathana Rebouças", "computer-screen-showing-google-search-c4aT8MfEzdw", "photo-1586125674857-4eb86880905d"),
  "icone-enveloppe": photo("icone-enveloppe", "Une icône d'enveloppe bleue représentant le courrier électronique", "Mariia Berezovsky", "HyyHIYz_l0A", "photo-1683117927786-f146451082fb"),
  "application-mail": photo("application-mail", "L'icône d'une messagerie sur un téléphone, avec deux messages non lus", "Brett Jordan", "LPZy4da9aRo", "photo-1596526131083-e8c633c948d2"),

  // Vie scolaire et établissements
  "classe-table": photo("classe-table", "Une enseignante accompagne des élèves autour d'une table de classe", "Rewired Digital", "teacher-guiding-children-drawing-at-a-table-kPkRpy6pIIg", "photo-1761604478724-13fe879468cf"),
  "uniformes-sourire": photo("uniformes-sourire", "Deux élèves souriants en uniforme scolaire", "TopSphere Media", "2-smiling-boys-in-uniform-oOHBxlGADx4", "photo-1548102249-acdce64fffbd"),
  "eleve-ordinateur": photo("eleve-ordinateur", "Une jeune élève concentrée devant son ordinateur portable", "UK Black Tech", "a-little-girl-sitting-in-front-of-a-laptop-computer-CPAcOKMZGiw", "photo-1653566031285-8e198bca09d5"),
  "bureau-direction": photo("bureau-direction", "Une responsable travaillant sur son ordinateur portable dans un bureau lumineux", "Daniel Thomas", "woman-using-laptop-in-workspace-HA-0i0E7sq4", "photo-1604933762021-54a5858c9832"),
  "laboratoire-sciences": photo("laboratoire-sciences", "Une étudiante observe une préparation au microscope en laboratoire", "Chidera Faustina Okeke", "young-woman-using-a-microscope-in-a-science-lab-SjzZV4JOge8", "photo-1766297248084-b32bacb4a1e4"),
  "cahier-regle": photo("cahier-regle", "Une élève trace soigneusement une figure à la règle dans son cahier", "David Geneugelijk", "a-student-carefully-draws-lines-with-a-ruler-zzcHmwBaG0w", "photo-1744809495173-217ca4faa8bc"),
  // Industrie : visuels du site de l'Institut Polytechnique Jameson (sans personnes)
  "ipj-atelier-cnc": atelier("atelier-cnc", "Une fraiseuse à commande numérique usine une pièce en aluminium sous arrosage", "aluminum Zheng ji", "sxtClAGwRck", "photo-1740209475472-aa7d280f7452"),
  "ipj-usine-automatisee": atelier("usine-automatisee", "Une ligne de production entièrement automatisée dans une usine moderne", "Homa Appliances", "pWUyHVJgLhg", "photo-1717386255773-1e3037c81788"),
  "ipj-tour-usinage": atelier("tour-usinage", "Une barre métallique tenue dans le mandrin d'un tour, usinée par un outil de coupe", "Sven Daniel", "eaanLTG7TCU", "photo-1666634157070-6fd830fb5672"),
  "ipj-pupitre-commande": atelier("pupitre-commande", "Le pupitre à écran tactile d'une machine de production industrielle", "Homa Appliances", "_XDK4naBbgw", "photo-1717386255773-a456c611dc4e"),
  "ipj-decoupe-laser": atelier("decoupe-laser", "Une machine de découpe laser industrielle travaille une tôle d'acier", "Zoshua Colah", "x0Q7F6h-dXk", "photo-1764114235891-66ff86abaf87"),
  "ipj-armoire-electrique": atelier("armoire-electrique", "Une armoire électrique industrielle ouverte, avec ses automates, borniers et câbles", "Raymond Sime", "NAchd3UmxXo", "photo-1780034766312-73825064806c"),
  "ipj-tableau-disjoncteurs": atelier("tableau-disjoncteurs", "Un tableau électrique équipé de disjoncteurs et d'un câblage soigné", "Markus Spiske", "kK7uPfb2YWU", "photo-1544724569-5f546fd6f2b5"),
  "ipj-robots-industriels": atelier("robots-industriels", "Des robots industriels orange alignés sur une chaîne de fabrication", "Simon Kadula", "8gr6bObQLOI", "photo-1647427060118-4911c9821b82"),
  "ipj-bras-robotique": atelier("bras-robotique", "Un bras robotique collaboratif posé sur un plateau de travail", "Maria Teneva", "xk9htrFBeAw", "photo-1635186646209-962eddb4d094"),
  "ipj-banc-electronique": atelier("banc-electronique", "Un banc d'essais électrotechnique avec ses appareils de mesure et ses cordons", "Erinada Valpurgieva", "QCOg4dicY74", "photo-1645639417590-32e8778b2141"),
  "ipj-plans-pieces": atelier("plans-pieces", "Deux pièces mécaniques usinées posées sur leurs plans de définition", "EnCata PD", "SRqJ3eli-4I", "photo-1769147339214-076740872485"),
  "ipj-plans-dessin": atelier("plans-dessin", "Des plans techniques avec crayons, règle métallique et tube à dessins", "Lucas Kepner", "Yn8D5B8C-eY", "photo-1603901622056-0a5bee231395"),
  "ipj-tour-atelier": atelier("tour-atelier", "Un tour conventionnel dans un atelier de mécanique, entouré de copeaux", "Zoshua Colah", "Q5swzOgCkgo", "photo-1764114441097-6a475eca993d"),
} as const satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof PHOTOS;

export const PHOTO_KEYS = Object.keys(PHOTOS) as PhotoKey[];

export const isPhotoKey = (key: string | null | undefined): key is PhotoKey => !!key && key in PHOTOS;

/**
 * Clés retirées, encore présentes dans les contenus déjà enregistrés en base :
 * elles pointent vers leur remplaçante en attendant la prochaine injection.
 */
const RETIRED_PHOTOS: Record<string, PhotoKey> = {
  "couple-ordinateur": "portable-fenetre",
  "mains-clavier": "clavier-lumineux",
  "aide-ordinateur": "bureau-notes",
};

/** La clé à afficher pour une valeur enregistrée, ou null si elle ne correspond à rien. */
export const resolvePhotoKey = (key: string | null | undefined): PhotoKey | null => {
  if (isPhotoKey(key)) return key;
  return (key && RETIRED_PHOTOS[key]) || null;
};
