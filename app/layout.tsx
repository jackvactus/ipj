import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { NavigationGuard } from "@/components/navigation-guard";
import { Splash } from "@/components/splash";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { SITE } from "@/lib/site";
import "./globals.css";

// Archivo : une seule famille variable ; l'axe de largeur sert aux titres, les chiffres restent tabulaires.
const sans = Archivo({ subsets: ["latin"], variable: "--font-sans", display: "swap", axes: ["wdth"] });
const display = Archivo({ subsets: ["latin"], variable: "--font-display", display: "swap", axes: ["wdth"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "GNOSIS | Smart School ERP pour les écoles d'Afrique de l'Ouest", template: "%s | GNOSIS" },
  description:
    "Une formation en ligne complète en algorithmique, programmation en C et bases de données relationnelles avec SQL : cours, traces pas à pas, exercices corrigés, bac à sable SQL et évaluations.",
  applicationName: "GNOSIS",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: "GNOSIS",
    title: "GNOSIS | Smart School ERP",
    description: "Learn · Manage · Excel. L'ERP scolaire d'INOV AFRIK.",
  },
  twitter: {
    card: "summary_large_image",
    title: "GNOSIS | Smart School ERP",
    description: "Learn · Manage · Excel. L'ERP scolaire d'INOV AFRIK.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#081224" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning className={`${sans.variable} ${display.variable}`}>
      <body className="font-sans">
        <Splash />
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
