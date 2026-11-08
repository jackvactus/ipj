import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Bricolage_Grotesque } from "next/font/google";
import { NavigationGuard } from "@/components/navigation-guard";
import { Splash } from "@/components/splash";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { SITE } from "@/lib/site";
import "./globals.css";

// Atkinson Hyperlegible a été dessinée pour la lisibilité, même sur de longues leçons.
const sans = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-sans",
  display: "swap",
});
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} | Formation en ligne : algorithmique, langage C et SQL`, template: `%s | ${SITE.name}` },
  description:
    "Une formation en ligne complète en algorithmique, programmation en C et bases de données relationnelles avec SQL : cours, traces pas à pas, exercices corrigés, bac à sable SQL et évaluations.",
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "/",
    siteName: `${SITE.name} | ${SITE.organization}`,
    title: `${SITE.name} | ${SITE.organization}`,
    description: "Algorithmique, langage C et SQL : une formation en ligne complète, interactive et corrigée.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} | ${SITE.organization}`,
    description: "Algorithmique, langage C et SQL : une formation en ligne complète, interactive et corrigée.",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f9fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0a141b" },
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
