"use server";

import type { PostgrestError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { dealSchema, dealStageSchema, NO_OWNER, type DealFormValues } from "@/lib/deals/schema";
import { createClient } from "@/lib/supabase/server";
import type { TablesInsert } from "@/lib/supabase/database.types";
import type { ActionResult } from "@/lib/workspaces/actions";
import { getActiveWorkspace, getCurrentUser } from "@/lib/workspaces/queries";
import type { DealStage } from "@/types/deal";

/**
 * Mutações de negócios, sempre no workspace ativo (resolvido no servidor, nunca
 * vindo do client). Quem garante o isolamento e as permissões é a RLS.
 */

const idSchema = z.string().uuid();

const NOT_FOUND = "Negócio não encontrado ou você não tem permissão para alterá-lo.";

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function describeDbError(error: PostgrestError, fallback: string) {
  // RLS: fora do workspace ou responsável que não é membro.
  if (error.code === "42501") return "Você não tem permissão para fazer isso neste workspace.";
  // FK (lead_id, workspace_id): lead excluído ou de outro workspace.
  if (error.code === "23503") return "O lead vinculado não existe mais neste workspace.";
  console.error(error);
  return fallback;
}

async function requireWorkspace() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = await getActiveWorkspace();
  if (!workspace) redirect("/onboarding");
  return workspace;
}

function toRow(values: DealFormValues): Omit<TablesInsert<"deals">, "workspace_id"> {
  return {
    title: values.title,
    value: values.value,
    lead_id: values.leadId,
    owner_id: values.ownerId === NO_OWNER ? null : values.ownerId,
    stage: values.stage,
    due_date: values.dueDate || null,
  };
}

function revalidateDeals() {
  revalidatePath("/pipeline");
  revalidatePath("/dashboard");
}

export async function createDeal(values: DealFormValues): Promise<ActionResult<{ id: string }>> {
  const workspace = await requireWorkspace();
  const parsed = dealSchema.safeParse(values);
  if (!parsed.success) return fail("Confira os campos do formulário.");

  const supabase = createClient();
  const { data: deal, error } = await supabase
    .from("deals")
    .insert({ ...toRow(parsed.data), workspace_id: workspace.id })
    .select("id")
    .single();

  if (error)
    return fail(describeDbError(error, "Não foi possível criar o negócio. Tente novamente."));

  revalidateDeals();
  return { ok: true, data: { id: deal.id } };
}

export async function updateDeal(dealId: string, values: DealFormValues): Promise<ActionResult> {
  const workspace = await requireWorkspace();
  if (!idSchema.safeParse(dealId).success) return fail(NOT_FOUND);
  const parsed = dealSchema.safeParse(values);
  if (!parsed.success) return fail("Confira os campos do formulário.");

  const supabase = createClient();
  const { data: rows, error } = await supabase
    .from("deals")
    .update(toRow(parsed.data))
    .eq("id", dealId)
    .eq("workspace_id", workspace.id)
    .select("id");

  if (error) return fail(describeDbError(error, "Não foi possível salvar. Tente novamente."));
  // RLS de UPDATE filtra silenciosamente: 0 linhas = negócio inexistente ou sem acesso.
  if (rows.length === 0) return fail(NOT_FOUND);

  revalidateDeals();
  return { ok: true, data: undefined };
}

/** Chamada pelo drag-and-drop do Kanban: só troca a etapa. */
export async function moveDealStage(dealId: string, stage: DealStage): Promise<ActionResult> {
  const workspace = await requireWorkspace();
  if (!idSchema.safeParse(dealId).success) return fail(NOT_FOUND);
  if (!dealStageSchema.safeParse(stage).success) return fail("Etapa inválida.");

  const supabase = createClient();
  const { data: rows, error } = await supabase
    .from("deals")
    .update({ stage })
    .eq("id", dealId)
    .eq("workspace_id", workspace.id)
    .select("id");

  if (error)
    return fail(describeDbError(error, "Não foi possível mover o negócio. Tente novamente."));
  if (rows.length === 0) return fail(NOT_FOUND);

  revalidateDeals();
  return { ok: true, data: undefined };
}
