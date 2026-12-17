import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PipelineBoard } from "@/components/kanban/pipeline-board";
import { getDeals } from "@/lib/deals/queries";
import { getLeadOwnerOptions, getLeads } from "@/lib/leads/queries";
import { getActiveWorkspace } from "@/lib/workspaces/queries";

export const metadata: Metadata = {
  title: "Pipeline",
};

export default async function PipelinePage() {
  const workspace = await getActiveWorkspace();
  if (!workspace) redirect("/onboarding");

  const [deals, leads, owners] = await Promise.all([
    getDeals(workspace.id),
    getLeads(workspace.id, { q: "", status: "all", owner: "all", period: "all" }),
    getLeadOwnerOptions(workspace.id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">Pipeline</h1>
        <p className="text-sm text-muted-foreground">Acompanhe seus negócios por etapa do funil.</p>
      </div>

      <PipelineBoard
        initialDeals={deals}
        leads={[...leads].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))}
        owners={owners}
      />
    </div>
  );
}
