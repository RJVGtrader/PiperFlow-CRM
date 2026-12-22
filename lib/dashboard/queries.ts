import { createClient } from "@/lib/supabase/server";
import type { LeadCounts } from "@/lib/metrics";
import type { Lead } from "@/types/lead";

/**
 * Leituras do dashboard. Os negócios vêm de getDeals (lib/deals/queries) e as
 * contas ficam em lib/metrics; aqui só o que o dashboard precisa a mais.
 * Escopo explícito por workspace, isolamento garantido pela RLS.
 */

/** Total de leads e quantos estão qualificados, sem trazer as linhas. */
export async function getLeadCounts(workspaceId: string): Promise<LeadCounts> {
  const supabase = createClient();
  const [total, qualified] = await Promise.all([
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId),
    supabase
      .from("leads")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("status", "qualificado"),
  ]);

  if (total.error) throw total.error;
  if (qualified.error) throw qualified.error;
  return { total: total.count ?? 0, qualified: qualified.count ?? 0 };
}

/** Nome e empresa dos leads informados (para a tabela de próximos prazos). */
export async function getLeadsByIds(
  workspaceId: string,
  leadIds: string[]
): Promise<Pick<Lead, "id" | "name" | "company">[]> {
  if (leadIds.length === 0) return [];

  const supabase = createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("id, name, company")
    .eq("workspace_id", workspaceId)
    .in("id", Array.from(new Set(leadIds)));

  if (error) throw error;
  return data.map((lead) => ({ id: lead.id, name: lead.name, company: lead.company ?? "" }));
}
