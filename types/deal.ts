import type { Enums } from "@/lib/supabase/database.types";

export type DealStage = Enums<"deal_stage">;

export interface Deal {
  id: string;
  title: string;
  value: number;
  stage: DealStage;
  leadId: string;
  /** Membro responsável (null = sem responsável). */
  ownerId: string | null;
  /** Nome do responsável; "" quando não há. */
  ownerName: string;
  /** Prazo em YYYY-MM-DD; null quando não definido. */
  dueDate: string | null;
}
