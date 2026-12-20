import {
  AdmissionsPipelineScreen,
  EnrollStudentScreen,
  GradebookScreen,
  RollCallScreen,
  TimetableScreen,
} from "@/components/erp/screens/academics";
import { CashSessionScreen, CollectPaymentScreen, PayrollScreen, TrialBalanceScreen } from "@/components/erp/screens/finance-ops";
import { IntegrationsScreen, LibraryLoansScreen, ScanBadgeScreen } from "@/components/erp/screens/services";
import { AccountsScreen, AppearanceScreen, BackupScreen, DataScreen, EstablishmentScreen, ImportScreen, RolesScreen, SettingsHomeScreen } from "@/components/erp/screens/settings";
import { SiteScreen } from "@/components/erp/screens/site";
import { DiagnosticScreen } from "@/components/erp/screens/diagnostic";
import { MediathequeScreen } from "@/components/erp/screens/mediatheque";
import { DocumentSettingsScreen, ExpenseScreen, InvoiceDocumentScreen, JournalEntryScreen, QuoteScreen, ReceiptScreen, StatementScreen } from "@/components/erp/screens/finance-documents";

type Params = Record<string, string | string[] | undefined>;
type Screen = (p: { id: string; searchParams: Params }) => React.ReactNode | Promise<React.ReactNode>;

/**
 * Écrans dédiés, prioritaires sur les listes génériques. Clé : « module/écran »,
 * « module/:id » (identifiant directement sous le module) ou « module/écran/:id ».
 */
export const SPECIAL_PAGES: Record<string, Screen> = {
  "scolarite/eleves/nouveau": () => <EnrollStudentScreen />,
  "presences/appel": ({ searchParams }) => <RollCallScreen searchParams={searchParams} />,
  "notes/:id": ({ id }) => <GradebookScreen id={id} />,
  "finances/encaisser": ({ searchParams }) => <CollectPaymentScreen searchParams={searchParams} />,
  "finances/caisse": () => <CashSessionScreen />,
  "finances/balance": () => <TrialBalanceScreen />,
  "finances/factures/:id": ({ id, searchParams }) => <InvoiceDocumentScreen id={id} searchParams={searchParams} />,
  "finances/paiements/:id": ({ id }) => <ReceiptScreen id={id} />,
  "finances/devis/:id": ({ id, searchParams }) => <QuoteScreen id={id} edit={searchParams.modifier === "1"} />,
  "finances/ecritures/:id": ({ id }) => <JournalEntryScreen id={id} />,
  "finances/depenses/:id": ({ id, searchParams }) => <ExpenseScreen id={id} searchParams={searchParams} />,
  "finances/releves": ({ searchParams }) => <StatementScreen searchParams={searchParams} />,
  "securite/scan": () => <ScanBadgeScreen />,
  "bibliotheque/prets": () => <LibraryLoansScreen />,
  "parametres/roles": () => <RolesScreen />,
  "parametres/apparence": () => <AppearanceScreen />,
  "parametres/documents": () => <DocumentSettingsScreen />,
  "parametres/comptes": () => <AccountsScreen />,
  "parametres/etablissement": () => <EstablishmentScreen />,
  "parametres/integrations": () => <IntegrationsScreen />,
  "parametres/donnees": () => <DataScreen />,
  "parametres/importation": () => <ImportScreen />,
  "parametres/sauvegardes": () => <BackupScreen />,
  "parametres/diagnostic": () => <DiagnosticScreen />,
  "parametres/site": ({ searchParams }) => <SiteScreen tab={typeof searchParams?.onglet === "string" ? searchParams.onglet : undefined} />,
};

/** Accueil dédié d'un module (/erp/{module}). */
export const SPECIAL_ROOTS: Record<string, (p: { searchParams: Params }) => React.ReactNode | Promise<React.ReactNode>> = {
  parametres: () => <SettingsHomeScreen />,
  admissions: () => <AdmissionsPipelineScreen />,
  "emplois-du-temps": ({ searchParams }) => <TimetableScreen searchParams={searchParams} />,
  paie: () => <PayrollScreen />,
  mediatheque: () => <MediathequeScreen />,
};
