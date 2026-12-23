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
  title: { default: "IPJ | Institut Polytechnique Jameson, l'Université des Entreprises à Lomé", template: "%s | IPJ" },
  description:
    "Institut Polytechnique Jameson (IPJ), Lomé : établissement privé d'enseignement supérieur agréé. BTS, licences professionnelles et certifications en génie mécanique, industriel, électrique, électronique et informatique industrielle. Former pour l'industrie.",
  applicationName: "IPJ",
  keywords: ["IPJ", "Institut Polytechnique Jameson", "Lomé", "Togo", "BTS", "licence professionnelle", "génie mécanique", "génie électrique", "électronique", "informatique industrielle", "maintenance industrielle", "automatisme", "QHSE"],
  // Application installée sur iPhone et iPad : plein écran, barre d'état fondue dans l'en-tête.
  appleWebApp: { capable: true, title: "IPJ", statusBarStyle: "default" },
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "Institut Polytechnique Jameson",
    title: "IPJ | Institut Polytechnique Jameson",
    description: `${SITE.motto} — ${SITE.mottoFr}. BTS, licences professionnelles et certifications en sciences de l'ingénieur à Lomé.`,
  },
  twitter: {
    card: "summary_large_image",
    title: "IPJ | Institut Polytechnique Jameson",
    description: `${SITE.motto} — ${SITE.mottoFr}. BTS, licences professionnelles et certifications à Lomé.`,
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
