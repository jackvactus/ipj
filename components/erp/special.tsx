import { AccountsScreen, DataScreen, EstablishmentScreen, RolesScreen } from "@/components/erp/screens/settings";

type Params = Record<string, string | string[] | undefined>;
type Screen = (p: { id: string; searchParams: Params }) => React.ReactNode | Promise<React.ReactNode>;

/**
 * Écrans dédiés, prioritaires sur les listes génériques. Clé : « module/écran »,
 * « module/:id » (identifiant directement sous le module) ou « module/écran/:id ».
 */
export const SPECIAL_PAGES: Record<string, Screen> = {
  "parametres/roles": () => <RolesScreen />,
  "parametres/comptes": () => <AccountsScreen />,
  "parametres/etablissement": () => <EstablishmentScreen />,
  "parametres/donnees": () => <DataScreen />,
};

/** Accueil dédié d'un module (/erp/{module}). */
export const SPECIAL_ROOTS: Record<string, (p: { searchParams: Params }) => React.ReactNode | Promise<React.ReactNode>> = {};
