/**
 * Produit toutes les déclinaisons du logo à partir de public/ipj/images.png :
 * favicon, icônes d'application, emblème pour les fonds sombres, image de partage.
 *
 * Usage : npm run brand:build
 *
 * L'image source est un carré découpé dans une bannière : son titre est coupé
 * aux deux bords. On n'en garde donc que l'emblème, avec ou sans sa devise, et
 * le nom de l'institut est écrit en texte sur le site.
 */
import { writeFileSync } from "node:fs";
import sharp from "sharp";

const SOURCE = "public/ipj/images.png";
const BLUE = { r: 8, g: 94, b: 144 };
const WHITE = { r: 255, g: 255, b: 255 };

// Repères mesurés sur l'image source.
const TITLE_BOTTOM = 110;
/** Sous l'emblème, l'image porte un filet parasite. */
const EMBLEM_BOTTOM = 398;
const GEAR = { x: 229, y: 279, radius: 105 };
/** Bord supérieur du faisceau de circuits, de (90, 345) à (355, 187). */
const circuitTop = (x) => 345 + ((x - 90) * (187 - 345)) / (355 - 90) - 10;

const { data, info } = await sharp(SOURCE).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height, channels } = info;

/** Couverture du blanc sur le fond bleu, de 0 à 1 : l'anticrénelage est conservé. */
const coverage = new Float32Array(width * height);
for (let i = 0; i < coverage.length; i++) {
  coverage[i] = Math.min(1, Math.max(0, (data[i * channels] - BLUE.r) / (255 - BLUE.r)));
}

const isMotto = (x, y) => Math.hypot(x - GEAR.x, y - GEAR.y) > GEAR.radius && y < circuitTop(x);

function mask({ motto }) {
  const out = new Float32Array(coverage);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (y < TITLE_BOTTOM || y > EMBLEM_BOTTOM || (!motto && isMotto(x, y))) out[y * width + x] = 0;
    }
  }
  return out;
}

/** Épaissit les traits, pour qu'ils survivent aux très petites tailles. */
function dilate(source, radius) {
  const out = new Float32Array(source.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let best = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height || dx * dx + dy * dy > radius * radius) continue;
          best = Math.max(best, source[ny * width + nx]);
        }
      }
      out[y * width + x] = best;
    }
  }
  return out;
}

function bounds(source) {
  let left = width;
  let right = 0;
  let top = height;
  let bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (source[y * width + x] < 0.3) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/** Le masque devient une image blanche sur fond transparent. */
function whiteOnTransparent(source) {
  const rgba = Buffer.alloc(width * height * 4, 255);
  for (let i = 0; i < source.length; i++) rgba[i * 4 + 3] = Math.round(source[i] * 255);
  return sharp(rgba, { raw: { width, height, channels: 4 } }).png();
}

const cropped = async (source) => sharp(await whiteOnTransparent(source).toBuffer()).extract(bounds(source)).png().toBuffer();

const rounded = (size, radius) =>
  Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#fff"/></svg>`);

/** Tuile bleue arrondie portant l'emblème. */
async function tile(emblem, size, { padding = 0.14, radius = 0.22, square = false } = {}) {
  const inner = Math.round(size * (1 - 2 * padding));
  const mark = await sharp(emblem).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "lanczos3" }).toBuffer();
  const base = sharp({ create: { width: size, height: size, channels: 4, background: { ...BLUE, alpha: 1 } } })
    .composite([{ input: mark, gravity: "center" }])
    .png();
  if (square) return base.toBuffer();
  return sharp(await base.toBuffer())
    .composite([{ input: rounded(size, Math.round(size * radius)), blend: "dest-in" }])
    .png()
    .toBuffer();
}

/** Fichier .ico : un en-tête, un répertoire, puis les images PNG telles quelles. */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const directory = Buffer.alloc(16 * images.length);
  let offset = header.length + directory.length;
  images.forEach(({ size, png }, index) => {
    const at = index * 16;
    directory.writeUInt8(size === 256 ? 0 : size, at);
    directory.writeUInt8(size === 256 ? 0 : size, at + 1);
    directory.writeUInt16LE(1, at + 4);
    directory.writeUInt16LE(32, at + 6);
    directory.writeUInt32LE(png.length, at + 8);
    directory.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([header, directory, ...images.map((image) => image.png)]);
}

const plain = mask({ motto: false });
const emblem = await cropped(plain);
const withMotto = await cropped(mask({ motto: true }));

writeFileSync("public/ipj/embleme-blanc.png", emblem);
writeFileSync("public/ipj/logo-blanc.png", withMotto);
writeFileSync("public/ipj/icone.png", await tile(emblem, 256, { padding: 0.13 }));

// Aux plus petites tailles, l'engrenage remplit l'icône et ses circuits sortent du cadre.
const reach = GEAR.radius + 3;
const gear = await sharp(await whiteOnTransparent(dilate(plain, 3)).toBuffer())
  .extract({ left: GEAR.x - reach, top: GEAR.y - reach, width: reach * 2, height: reach * 2 })
  .png()
  .toBuffer();
const small = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, png: await tile(size < 48 ? gear : emblem, size, { padding: size < 48 ? 0 : 0.08 }) })),
);
writeFileSync("app/favicon.ico", ico(small));
// L'onglet affiche 16 ou 32 pixels : une icône dédiée y reste nette.
writeFileSync("app/icon1.png", await tile(gear, 32, { padding: 0 }));
writeFileSync("app/icon2.png", await tile(emblem, 192, { padding: 0.12 }));
writeFileSync("public/ipj/icone-512.png", await tile(emblem, 512, { padding: 0.12 }));
// iOS arrondit lui-même les angles et refuse la transparence.
writeFileSync("app/apple-icon.png", await tile(emblem, 180, { padding: 0.14, square: true }));

// Application installable (PWA) : icônes classiques, et « maskable » à fond plein
// avec une marge de sécurité, que le système découpe à sa forme.
writeFileSync("public/pwa/icone-192.png", await tile(emblem, 192, { padding: 0.12 }));
writeFileSync("public/pwa/icone-512.png", await tile(emblem, 512, { padding: 0.12 }));
writeFileSync("public/pwa/maskable-192.png", await tile(emblem, 192, { padding: 0.22, square: true }));
writeFileSync("public/pwa/maskable-512.png", await tile(emblem, 512, { padding: 0.22, square: true }));

// Image affichée quand un lien vers le site est partagé.
const WIDTH = 1200;
const HEIGHT = 630;
const background = Buffer.from(`
<svg width="${WIDTH}" height="${HEIGHT}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b6da6"/><stop offset="1" stop-color="#062c45"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#g)"/>
  <rect x="96" y="150" width="88" height="8" rx="4" fill="#f6bf4c"/>
  <text x="96" y="238" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="54" font-weight="700">Institut Polytechnique</text>
  <text x="96" y="310" fill="#ffffff" font-family="Segoe UI, Arial, sans-serif" font-size="54" font-weight="700">Jameson</text>
  <text x="96" y="372" fill="#cfe6f4" font-family="Segoe UI, Arial, sans-serif" font-size="30">L’Université des Entreprises · Lomé</text>
  <text x="96" y="420" fill="#cfe6f4" font-family="Segoe UI, Arial, sans-serif" font-size="26">BTS · Licences professionnelles · Certifications</text>
  <text x="96" y="530" fill="#f6bf4c" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="700">Plus qu’un diplôme : un métier</text>
</svg>`);
const mark = await sharp(withMotto).resize(360, 360, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
await sharp(background)
  .composite([{ input: mark, left: WIDTH - 360 - 70, top: Math.round((HEIGHT - 360) / 2) }])
  .png({ compressionLevel: 9 })
  .toFile("app/opengraph-image.png");

console.log("Logo décliné : favicon, icônes, emblèmes et image de partage.");
