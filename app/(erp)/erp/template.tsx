/** Rejoué à chaque changement d'écran : le contenu glisse doucement en place, la barre latérale ne bouge pas. */
export default function ErpTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
