/** Rejoué à chaque changement de page publique, sous l'en-tête qui reste en place. */
export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
