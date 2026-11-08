/** Rejoué à chaque changement de page, contrairement au gabarit de la barre latérale. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-fade-up">{children}</div>;
}
