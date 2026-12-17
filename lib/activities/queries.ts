import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import type { Activity, ActivityType } from "@/types/activity";

interface ActivityRow {
  id: string;
  lead_id: string;
  type: ActivityType;
  description: string;
  occurred_at: string;
  author: { full_name: string; email: string } | null;
}

function toActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    leadId: row.lead_id,
    type: row.type,
    description: row.description,
    author: row.author ? row.author.full_name || row.author.email : "Ex-membro",
    date: row.occurred_at,
  };
}

/** Timeline do lead, da mais recente para a mais antiga. Isolamento garantido pela RLS. */
export async function getLeadActivities(workspaceId: string, leadId: string): Promise<Activity[]> {
  // Id inválido na URL: a página cai no 404 pelo getLead; aqui só evita o erro de cast no Postgres.
  if (!z.string().uuid().safeParse(leadId).success) return [];

  const supabase = createClient();
  const { data, error } = await supabase
    .from("activities")
    .select("id, lead_id, type, description, occurred_at, author:profiles(full_name, email)")
    .eq("workspace_id", workspaceId)
    .eq("lead_id", leadId)
    .order("occurred_at", { ascending: false });

  if (error) throw error;
  return data.map(toActivity);
}
