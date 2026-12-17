import { createClient } from "@/lib/supabase/server";
import type { Deal, DealStage } from "@/types/deal";

/**
 * Leituras de negócios. O filtro por workspace deixa a consulta explícita, mas
 * quem garante o isolamento é a RLS.
 */

interface DealRow {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  lead_id: string;
  owner_id: string | null;
  due_date: string | null;
  owner: { full_name: string; email: string } | null;
}

function toDeal(row: DealRow): Deal {
  return {
    id: row.id,
    title: row.title,
    value: Number(row.value),
    stage: row.stage,
    leadId: row.lead_id,
    ownerId: row.owner_id,
    ownerName: row.owner ? row.owner.full_name || row.owner.email : "",
    dueDate: row.due_date,
  };
}

export async function getDeals(workspaceId: string): Promise<Deal[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("deals")
    .select(
      "id, title, value, stage, lead_id, owner_id, due_date, owner:profiles(full_name, email)"
    )
    .eq("workspace_id", workspaceId)
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data.map(toDeal);
}
