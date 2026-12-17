"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { activitySchema, type ActivityInput } from "@/lib/activities/schema";
import { createClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/workspaces/actions";
import { getActiveWorkspace, getCurrentUser } from "@/lib/workspaces/queries";

const idSchema = z.string().uuid();

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

/** Registra uma atividade no lead, sempre com o usuário logado como autor (exigido pela RLS). */
export async function createActivity(leadId: string, values: ActivityInput): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = await getActiveWorkspace();
  if (!workspace) redirect("/onboarding");

  if (!idSchema.safeParse(leadId).success) return fail("Lead não encontrado.");
  const parsed = activitySchema.safeParse(values);
  if (!parsed.success) return fail("Confira os campos do formulário.");

  const supabase = createClient();
  const { error } = await supabase.from("activities").insert({
    workspace_id: workspace.id,
    lead_id: leadId,
    type: parsed.data.type,
    description: parsed.data.description,
    occurred_at: parsed.data.occurredAt,
    author_id: user.id,
  });

  if (error) {
    if (error.code === "42501")
      return fail("Você não tem permissão para fazer isso neste workspace.");
    // FK (lead_id, workspace_id): lead excluído ou de outro workspace.
    if (error.code === "23503") return fail("Este lead não existe mais neste workspace.");
    console.error(error);
    return fail("Não foi possível registrar a atividade. Tente novamente.");
  }

  revalidatePath(`/leads/${leadId}`);
  return { ok: true, data: undefined };
}
