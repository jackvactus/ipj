/**
 * Logo complet GNOSIS et image de partage, avec la devise bilingue
 * « Learn · Grow · Succeed » / « Savoir · Compétences · Réussite ».
 *
 * Usage : npm run brand:gnosis
 *
 * La source est le logo d'origine (1536 × 1024), qui portait une ancienne devise.
 * On garde l'emblème, le nom et « Smart School ERP » (le haut de l'image) et le
 * bandeau « Powered by INOV AFRIK » ; la devise est réécrite entre les deux, dans
 * le style d'origine : italique bleu, points dorés, puis sa traduction en dessous.
 * Le texte est rendu avec Segoe UI (Windows) : lancer ce script sous Windows.
 */
import sharp from "sharp";

const SOURCE = "public/images/3a24d85d-6e14-487f-b883-d3cb23f54a55.png";
const MOTTO_EN = ["Learn", "Grow", "Succeed"];
const MOTTO_FR = ["Savoir", "Compétences", "Réussite"];

// Repères mesurés sur l'image source (pixels).
const WIDTH = 1536;
const TOP_END = 600; // fin de « Smart School ERP » et de l'emblème
const PILL = { top: 705, bottom: 806 }; // bandeau « Powered by INOV AFRIK » et ses filets dorés
const MOTTO_CENTER_X = 955; // centre de la devise d'origine
const BLUE = "#0049a1"; // bleu de la devise d'origine
const GOLD = "#e7a834"; // points dorés d'origine
const GOLD_DARK = "#b9801c"; // doré assombri, lisible sur fond blanc
const WHITE = { r: 254, g: 254, b: 254 }; // fond de la source

// Mise en page de la nouvelle partie.
const EN_BASELINE = 668;
const FR_BASELINE = 730;
const PILL_TOP = 756;
const HEIGHT = PILL_TOP + (PILL.bottom - PILL.top) + 150;

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const joined = (words, gap, dotFill) =>
  words.map((w, i) => (i ? `<tspan fill="${dotFill}">${gap}•${gap}</tspan>` : "") + `<tspan>${escape(w)}</tspan>`).join("");

const mottoSvg = Buffer.from(`
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <text x="${MOTTO_CENTER_X}" y="${EN_BASELINE}" text-anchor="middle" fill="${BLUE}"
        font-family="Segoe UI, Arial, sans-serif" font-style="italic" font-weight="500" font-size="66"
        xml:space="preserve">${joined(MOTTO_EN, "  ", GOLD)}</text>
  <text x="${MOTTO_CENTER_X}" y="${FR_BASELINE}" text-anchor="middle" fill="${GOLD_DARK}"
        font-family="Segoe UI, Arial, sans-serif" font-weight="600" font-size="31" letter-spacing="5"
        xml:space="preserve">${joined(MOTTO_FR.map((w) => w.toUpperCase()), " ", GOLD)}</text>
</svg>`);

const top = await sharp(SOURCE).extract({ left: 0, top: 0, width: WIDTH, height: TOP_END }).png().toBuffer();
const pill = await sharp(SOURCE).extract({ left: 0, top: PILL.top, width: WIDTH, height: PILL.bottom - PILL.top }).png().toBuffer();

const master = await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: WHITE } })
  .composite([
    { input: top, left: 0, top: 0 },
    { input: mottoSvg, left: 0, top: 0 },
    { input: pill, left: 0, top: PILL_TOP },
  ])
  .png()
  .toBuffer();

// Logo complet, rogné au plus près avec une marge régulière.
const trimmed = await sharp(master).trim({ background: WHITE, threshold: 12 }).toBuffer();
const MARGIN = 48;
const logo = await sharp(trimmed)
  .extend({ top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN, background: WHITE })
  .toBuffer();
await sharp(logo).webp({ quality: 92 }).toFile("public/images/gnosis/logo-complet.webp");

// Image affichée quand un lien vers le site est partagé (WhatsApp, Facebook, LinkedIn…).
const OG = { width: 1200, height: 630, box: { width: 1060, height: 540 } };
const fitted = await sharp(trimmed)
  .resize(OG.box.width, OG.box.height, { fit: "inside", kernel: "lanczos3" })
  .toBuffer({ resolveWithObject: true });
await sharp({ create: { width: OG.width, height: OG.height, channels: 3, background: WHITE } })
  .composite([
    {
      input: fitted.data,
      left: Math.round((OG.width - fitted.info.width) / 2),
      top: Math.round((OG.height - fitted.info.height) / 2),
    },
  ])
  .png({ compressionLevel: 9 })
  .toFile("app/opengraph-image.png");

console.log("Logo complet et image de partage GNOSIS régénérés avec la devise bilingue.");
