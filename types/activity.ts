import type { Enums } from "@/lib/supabase/database.types";

export type ActivityType = Enums<"activity_type">;

export interface Activity {
  id: string;
  leadId: string;
  type: ActivityType;
  author: string;
  description: string;
  /** Quando a atividade aconteceu (ISO 8601 com horário). */
  date: string;
}
