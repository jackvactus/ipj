/**
 * Informations de l'Institut, relevées sur son site officiel institutjameson.tg
 * (copie archivée d'avril 2024 : le domaine ne répond plus). Les coordonnées restent
 * modifiables dans Administration, Paramètres, sans toucher au code.
 *
 * Les tarifs de ce site datent de 2022 : ils ne sont volontairement pas repris.
 */
export const SCHOOL = {
  name: "Institut Polytechnique Jameson",
  shortName: "IPJ",
  kind: "Université d'entreprises",
  motto: "Former pour l'industrie",
  promise: "IPJ, plus qu'un diplôme : un métier !",
  presentation:
    "Basé à Lomé, dans le quartier de Hédzranawoé, l'Institut Polytechnique Jameson est une université d'entreprises et un centre de formation professionnelle aux métiers de l'industrie. Il fait une large part à la pratique sur des machines de production, et accompagne fortement ses apprenants vers l'emploi et l'entrepreneuriat.",
  founder: "Tettey Jameson",
  founderWords:
    "« Aujourd'hui il nous faut aller plus loin et contribuer à créer ce qui manque le plus […] : des compétences professionnelles directement employables. Des techniciens avec un vrai goût pour le métier, un sens de l'innovation, une approche de la démarche qualité et de la performance. »",
  address: {
    street: "Angle rue n°126 HDN et rue n°117 HDN",
    district: "Quartier Hédzranawoé, face à l'OTR",
    city: "Lomé, Togo",
    postal: "14 BP 79 Lomé 14, Togo",
  },
  phones: ["+228 91 16 11 11", "+228 22 22 81 81"],
  email: "direction@institutjameson.tg",
  mapUrl: "https://www.google.com/maps/search/?api=1&query=H%C3%A9dzranawo%C3%A9%2C%20Lom%C3%A9%2C%20Togo",
  socials: [
    { label: "Facebook", href: "https://www.facebook.com/Polytechjameson" },
    { label: "YouTube", href: "https://www.youtube.com/channel/UCp0YloX9rO--qqHjxIZsSVg/featured" },
  ],
  programmes: [
    {
      code: "MEI",
      title: "Maintenance des Équipements Industriels",
      text: "Une formation de technicien tournée vers la pratique sur des machines de production.",
    },
    {
      code: "MELEC",
      title: "Métiers de l'Électricité et de ses Environnements Connectés",
      text: "La maintenance des équipements électroniques connectés, avec un stage en entreprise ou un projet de création.",
    },
    {
      code: "CPI",
      title: "Conception des Produits Industriels et Développement Industriel",
      text: "Concevoir un produit et accompagner son développement industriel.",
    },
    {
      code: "Passerelle",
      title: "Passerelle vers l'Industrie",
      text: "Trois mois pour les jeunes motivés sans formation technique, qui ouvrent l'accès aux formations MEI ou MELEC.",
    },
    {
      code: "Samedis",
      title: "Les samedis de l'IPJ",
      text: "Des sessions de 4 à 7 heures pour renforcer ses compétences : bureautique, mécatronique, robotique ou automates.",
    },
    {
      code: "Incubateur",
      title: "L'incubateur IPJ",
      text: "De l'idée au projet, du projet à la réalisation : un accompagnement individualisé des entrepreneurs.",
    },
  ],
} as const;

export const schoolAddress = () => `${SCHOOL.address.street}, ${SCHOOL.address.district}, ${SCHOOL.address.city}`;
