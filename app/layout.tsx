import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { NavigationGuard } from "@/components/navigation-guard";
import { ServiceWorker } from "@/components/pwa/install";
import { Splash } from "@/components/splash";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { APPEARANCE_BOOT } from "@/lib/appearance";
import { INSTALL_CAPTURE, THEME_COLORS } from "@/lib/pwa";
import { SITE } from "@/lib/site";
import "./globals.css";

// Archivo : une seule famille variable ; l'axe de largeur sert aux titres, les chiffres restent tabulaires.
const sans = Archivo({ subsets: ["latin"], variable: "--font-sans", display: "swap", axes: ["wdth"] });
const display = Archivo({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "GNOSIS | Smart School ERP pour les écoles d'Afrique de l'Ouest", template: "%s | GNOSIS" },
  description:
    "GNOSIS par INOV AFRIK : ERP scolaire multi-établissements (scolarité, présences, notes, bulletins, finances FCFA, RH, paie, portails parents et élèves) et plateforme de formation intégrée.",
  applicationName: "GNOSIS",
  // Application installée sur iPhone et iPad : plein écran, barre d'état fondue dans l'en-tête.
  appleWebApp: { capable: true, title: "GNOSIS", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "GNOSIS",
    title: "GNOSIS | Smart School ERP",
    description: `${SITE.motto} — ${SITE.mottoFr}. L'ERP scolaire d'INOV AFRIK.`,
  },
  twitter: {
    card: "summary_large_image",
    title: "GNOSIS | Smart School ERP",
    description: `${SITE.motto} — ${SITE.mottoFr}. L'ERP scolaire d'INOV AFRIK.`,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Le contenu s'étend sous l'encoche ; les barres fixes ajoutent les marges de sécurité.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${sans.variable} ${display.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE }} />
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_BOOT }} />
      </head>
      <body className="font-sans">
        <Splash />
        <ServiceWorker />
        <NavigationGuard />
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[110] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:font-bold focus:text-primary-foreground"
        >
          Aller au contenu
        </a>
        <ThemeProvider>
          {children}
          <Toaster richColors position="top-center" />
        </ThemeProvider>
      </body>
    </html>
  );
}
