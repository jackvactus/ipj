import { CircleAlert, Download, Hourglass, MailCheck, Megaphone, Search } from "lucide-react";
import type { Metadata } from "next";
import { CampaignRetry } from "@/components/admin/campaign-retry";
import { ChartCard, SimpleAreaChart } from "@/components/app/charts";
import { EmptyState, Pagination, Section, StatCard } from "@/components/app/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireRole } from "@/lib/auth";
import { rows, unwrap } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Historique des emails" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 40;
const KINDS: Record<string, string> = { test: "Test", campaign: "Message groupé", report: "Rapport" };

type Log = { id: string; kind: string; recipient: string; recipient_name: string; subject: string; status: "pending" | "sent" | "failed"; error: string | null; created_at: string };
type Report = { sent: number; failed: number; pending: number; campaigns: number; by_day: { day: string; sent: number }[] };
type Campaign = { id: string; subject: string; audience: string; created_at: string; email_logs: { status: string }[] };

const shortDate = (value: string) => {
  const [, month, day] = value.split("-");
  return `${day}/${month}`;
};

export default async function EmailHistoryPage(props: { searchParams: Promise<{ q?: string; statut?: string; page?: string }> }) {
  const searchParams = await props.searchParams;
  await requireRole("admin");
  const supabase = await createClient();
  const page = Math.max(1, Number(searchParams.page) || 1);
  const q = (searchParams.q ?? "").trim().slice(0, 100);
  const status = ["sent", "failed", "pending"].find((s) => s === searchParams.statut);

  let query = supabase.from("email_logs").select("id, kind, recipient, recipient_name, subject, status, error, created_at", { count: "exact" }).order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  if (q) {
    const term = q.replace(/[%,()*\\]/g, " ");
    query = query.or(`recipient.ilike.%${term}%,recipient_name.ilike.%${term}%,subject.ilike.%${term}%`);
  }
  const from = (page - 1) * PAGE_SIZE;
  const [result, reportResult, campaignRows] = await Promise.all([
    query.range(from, from + PAGE_SIZE - 1),
    supabase.rpc("admin_email_report", { p_days: 30 }),
    supabase.from("email_campaigns").select("id, subject, audience, created_at, email_logs (status)").order("created_at", { ascending: false }).limit(8),
  ]);
  const logs = rows<Log>(result);
  const report = unwrap(reportResult) as Report;
  const campaigns = rows<Campaign>(campaignRows);
  const count = result.count ?? 0;
  const pages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const filters = { ...(q && { q }), ...(status && { statut: status }) };
  const total = report.sent + report.failed;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={MailCheck} label="Envoyés sur 30 jours" value={report.sent} hint={total ? `${Math.round((100 * report.sent) / total)} % de réussite` : "Aucun envoi pour le moment"} />
        <StatCard icon={CircleAlert} label="En échec" value={report.failed} />
        <StatCard icon={Hourglass} label="En attente" value={report.pending} />
        <StatCard icon={Megaphone} label="Messages groupés" value={report.campaigns} />
      </div>

      <div className="mt-6"><ChartCard title="Emails envoyés" description="Par jour, sur 30 jours"><SimpleAreaChart name="Emails envoyés" data={report.by_day.map((d) => ({ label: shortDate(d.day), value: d.sent }))} /></ChartCard></div>

      {campaigns.length > 0 && (
        <Section title="Derniers messages groupés" className="mt-6">
          <ul className="divide-y">
            {campaigns.map((campaign) => {
              const failed = campaign.email_logs.filter((l) => l.status === "failed").length;
              const sent = campaign.email_logs.filter((l) => l.status === "sent").length;
              return (
                <li key={campaign.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{campaign.subject}</span>
                    <span className="block text-sm text-muted-foreground">{formatDateTime(campaign.created_at)} · {sent} envoyé{sent > 1 ? "s" : ""}{failed ? `, ${failed} en échec` : ""}</span>
                  </span>
                  {failed > 0 && <CampaignRetry id={campaign.id} />}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <div className="mb-3 mt-8 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-xl font-bold">Tous les envois</h2>
        <Button asChild variant="outline" size="sm"><a href="/api/admin/export?type=emails"><Download aria-hidden className="mr-1.5 h-4 w-4" /> Exporter</a></Button>
      </div>
      <form className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-[14rem] flex-1">
          <Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input name="q" defaultValue={q} placeholder="Rechercher une personne ou un objet" aria-label="Rechercher" className="pl-9" />
        </div>
        <select name="statut" defaultValue={status ?? ""} aria-label="Filtrer par statut" className="h-10 rounded-lg border bg-card px-3">
          <option value="">Tous les statuts</option>
          <option value="sent">Envoyés</option>
          <option value="failed">En échec</option>
          <option value="pending">En attente</option>
        </select>
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>

      {logs.length === 0 ? (
        <EmptyState icon={MailCheck} title="Aucun envoi à afficher">Les emails envoyés par la plateforme apparaîtront ici.</EmptyState>
      ) : (
        <div className="surface overflow-x-auto">
          <Table className="min-w-[46rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Destinataire</TableHead>
                <TableHead>Objet</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="whitespace-nowrap">{formatDateTime(log.created_at)}</TableCell>
                  <TableCell>{log.recipient_name && <span className="block font-bold">{log.recipient_name}</span>}<span className="text-sm text-muted-foreground">{log.recipient}</span></TableCell>
                  <TableCell>{log.subject}</TableCell>
                  <TableCell>{KINDS[log.kind] ?? log.kind}</TableCell>
                  <TableCell>
                    {log.status === "sent" && <Badge className="bg-success text-success-foreground hover:bg-success">Envoyé</Badge>}
                    {log.status === "pending" && <Badge variant="secondary">En attente</Badge>}
                    {log.status === "failed" && <Badge variant="destructive" title={log.error ?? undefined}>En échec</Badge>}
                    {log.status === "failed" && log.error && <span className="mt-1 block max-w-xs text-xs text-muted-foreground">{log.error}</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <Pagination page={page} pages={pages} href={(p) => `/admin/emails/historique?${new URLSearchParams({ ...filters, page: String(p) })}`} />
    </>
  );
}
