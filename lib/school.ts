/**
 * Identité de l'Institut Polytechnique Jameson (IPJ), Lomé.
 *
 * Sources publiques : affiches officielles 2026-2027 (concours d'entrée, préinscriptions),
 * liste des établissements privés d'enseignement supérieur agréés 2026-2027 (n°93),
 * page Facebook de l'Institut, fiche Google, emplois du temps du premier semestre 2026-2027
 * et copie archivée de l'ancien site institutjameson.tg (2024, domaine hors ligne).
 * Les coordonnées restent modifiables depuis la plateforme (ERP → Site public), sans toucher au code.
 * Les tarifs de l'ancien site datent de 2022 : ils ne sont volontairement pas repris.
 */
export const SCHOOL = {
  name: "Institut Polytechnique Jameson",
  shortName: "IPJ",
  kind: "L'Université des Entreprises",
  motto: "Former pour l'industrie",
  promise: "IPJ, plus qu'un diplôme : un métier !",
  presentation:
    "Établissement privé d'enseignement supérieur agréé par l'État togolais, l'Institut Polytechnique Jameson forme à Lomé les techniciens et les ingénieurs dont l'industrie a besoin : BTS et licences professionnelles en sciences de l'ingénieur, certifications et formation continue. La pratique y occupe une place centrale, sur des machines de production, au plus près des entreprises.",
  accreditation: {
    number: "N°050/2026/MD-ESRS/SG/DES",
    list: "Liste des établissements privés d'enseignement supérieur agréés 2026-2027 (n°93)",
  },
  founder: "Tettey Jameson",
  founderWords:
    "« Passionné par l'industrie et amoureux fou de mon pays, le Togo, j'ai voulu contribuer à créer ce qui manque le plus : des compétences professionnelles directement employables. Des techniciens avec un vrai goût pour le métier, un sens de l'innovation, une approche de la démarche qualité et de la performance : l'élite professionnelle et les capitaines d'industrie de demain. »",
  address: {
    street: "Angle rue 177 HDN et rue 126 HDN",
    district: "Hédzranawoé, face à l'OTR, non loin du Voltic",
    city: "Lomé, Togo",
    postal: "14 BP 79 Lomé 14, Togo",
  },
  phones: ["+228 90 07 01 01", "+228 98 93 27 27"],
  /** Numéro joignable par WhatsApp (affiches 2026-2027). */
  whatsapp: "+228 90 07 01 01",
  email: "ipj.industrie@gmail.com",
  hours: [
    { days: "Lundi – vendredi", time: "07 h 30 – 17 h 00" },
    { days: "Samedi et dimanche", time: "Fermé (sauf sessions des Samedis de l'IPJ)" },
  ],
  geo: { lat: 6.1861915, lng: 1.2449493 },
  mapUrl: "https://www.google.com/maps/search/?api=1&query=6.1861915%2C1.2449493",
  preinscriptionUrl: "https://bit.ly/Pr%C3%A9_inscription_IPJ",
  socials: [
    { label: "Facebook", href: "https://www.facebook.com/p/Institut-Polytechnique-Jameson-IPJ-61591609125081/" },
    { label: "YouTube", href: "https://www.youtube.com/channel/UCp0YloX9rO--qqHjxIZsSVg" },
    { label: "TikTok", href: "https://www.tiktok.com/@ipj534" },
    { label: "LinkedIn", href: "https://tg.linkedin.com/in/institut-polytechnique-jameson-51278a244" },
  ],
  programmes: [
    {
      code: "BTS",
      title: "Brevet de Technicien Supérieur",
      text: "Électromécanique, électrotechnique, électronique et informatique industrielle : deux ans pour devenir technicien supérieur, avec une forte part d'atelier.",
    },
    {
      code: "Licence",
      title: "Licences professionnelles",
      text: "Génie mécanique, génie industriel, génie électrique, électronique et informatique industrielle : un tronc commun solide puis la spécialisation.",
    },
    {
      code: "Certifs",
      title: "Certifications professionnelles",
      text: "QHSE, sauvetage secourisme du travail (SST), automatisme et mécatronique, pour se rendre immédiatement opérationnel.",
    },
    {
      code: "Continue",
      title: "Formation continue",
      text: "Cours du soir, formations courtes et Samedis de l'IPJ pour les salariés et les entreprises qui veulent monter en compétences.",
    },
    {
      code: "Passerelle",
      title: "Passerelle vers l'industrie",
      text: "Trois mois pour les jeunes motivés sans formation technique, qui ouvrent l'accès aux formations de technicien.",
    },
    {
      code: "Incubateur",
      title: "L'incubateur IPJ",
      text: "De l'idée au projet, du projet à la réalisation : un accompagnement individualisé des porteurs de projets industriels et numériques.",
    },
  ],
} as const;

export const schoolAddress = () => `${SCHOOL.address.street}, ${SCHOOL.address.district}, ${SCHOOL.address.city}`;

/** Lien WhatsApp direct (chiffres seuls, sans le +). */
export const whatsappUrl = (phone: string = SCHOOL.whatsapp, text?: string) =>
  `https://wa.me/${phone.replace(/[^0-9]/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** Lien d'appel téléphonique. */
export const telUrl = (phone: string) => `tel:${phone.replace(/[^0-9+]/g, "")}`;
