import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Filter, KanbanSquare, Percent, Users, Wallet } from "lucide-react";

import { MetricCard } from "@/components/dashboard/metric-card";
import { SalesFunnelChart } from "@/components/dashboard/sales-funnel-chart";
import { UpcomingDealsTable } from "@/components/dashboard/upcoming-deals-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLeadCounts, getLeadsByIds } from "@/lib/dashboard/queries";
import { getDeals } from "@/lib/deals/queries";
import { getDashboardMetrics, getFunnelData, getUpcomingDeals } from "@/lib/metrics";
import { formatCurrency } from "@/lib/utils";
import { getActiveWorkspace, getCurrentUser } from "@/lib/workspaces/queries";

export const metadata: Metadata = {
  title: "Dashboard",
};

// Prazos ("hoje", "atrasado") dependem da data da requisição, não da data do build.
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [user, workspace] = await Promise.all([getCurrentUser(), getActiveWorkspace()]);
  if (!user) redirect("/login");
  if (!workspace) redirect("/onboarding");

  const [leadCounts, deals] = await Promise.all([
    getLeadCounts(workspace.id),
    getDeals(workspace.id),
  ]);

  const metrics = getDashboardMetrics(leadCounts, deals);
  const funnel = getFunnelData(deals);
  const upcomingDeals = getUpcomingDeals(deals, user.id);
  const upcomingLeads = await getLeadsByIds(
    workspace.id,
    upcomingDeals.map((deal) => deal.leadId)
  );
  const firstName = user.name.split(" ")[0] ?? "";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Olá, {firstName}</h1>
        <p className="text-sm text-muted-foreground">
          Veja como estão as vendas da sua equipe hoje.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Total de Leads"
          value={String(metrics.totalLeads)}
          icon={Users}
          description={`${metrics.qualifiedLeads} qualificados`}
        />
        <MetricCard
          label="Negócios Abertos"
          value={String(metrics.openDeals)}
          icon={KanbanSquare}
          description={`${metrics.dueThisWeek} com prazo nos próximos 7 dias`}
        />
        <MetricCard
          label="Valor do Pipeline"
          value={formatCurrency(metrics.pipelineValue)}
          icon={Wallet}
          description={`Ticket médio de ${formatCurrency(metrics.averageTicket)}`}
        />
        <MetricCard
          label="Taxa de Conversão"
          value={
            metrics.conversionRate === null ? "—" : `${Math.round(metrics.conversionRate * 100)}%`
          }
          icon={Percent}
          description={`${metrics.wonDeals} ganhos de ${metrics.closedDeals} fechados`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Funil de vendas</CardTitle>
          <CardDescription>Quantos negócios chegaram a cada etapa do pipeline.</CardDescription>
        </CardHeader>
        <CardContent>
          {deals.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <Filter className="size-6 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">
                O funil aparece quando houver negócios no pipeline.
              </p>
              <Link
                href="/pipeline"
                className="flex items-center gap-1 text-sm font-medium text-brand hover:underline"
              >
                Criar o primeiro negócio
                <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : (
            <SalesFunnelChart stages={funnel.stages} lostDeals={funnel.lostDeals} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
          <div className="space-y-1.5">
            <CardTitle className="text-base">Seus próximos prazos</CardTitle>
            <CardDescription>
              Seus negócios abertos, do prazo mais urgente ao mais distante.
            </CardDescription>
          </div>
          <Link
            href="/pipeline"
            className="flex shrink-0 items-center gap-1 text-sm font-medium text-brand hover:underline"
          >
            Ver pipeline
            <ArrowRight className="size-4" />
          </Link>
        </CardHeader>
        <CardContent>
          <UpcomingDealsTable deals={upcomingDeals} leads={upcomingLeads} />
        </CardContent>
      </Card>
    </div>
  );
}
