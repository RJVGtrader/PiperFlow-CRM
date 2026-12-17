import { z } from "zod";

import { NO_OWNER } from "@/lib/leads/schema";

export { NO_OWNER };

export const dealStageValues = [
  "novo_lead",
  "contato_realizado",
  "proposta_enviada",
  "negociacao",
  "fechado_ganho",
  "fechado_perdido",
] as const;

export const dealStageSchema = z.enum(dealStageValues);

/** numeric(12, 2) no banco. */
const MAX_VALUE = 9_999_999_999.99;

/**
 * Validação compartilhada entre o formulário (client) e as Server Actions,
 * alinhada ao banco: valor >= 0 e prazo opcional.
 */
export const dealSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Informe o título do negócio.")
    .max(160, "Use no máximo 160 caracteres."),
  value: z.coerce
    .number({ invalid_type_error: "Informe um valor válido." })
    .min(0, "O valor não pode ser negativo.")
    .max(MAX_VALUE, "Valor muito alto."),
  leadId: z.string().uuid("Selecione o lead vinculado."),
  ownerId: z.union([z.literal(NO_OWNER), z.string().uuid()]),
  stage: dealStageSchema,
  dueDate: z.string().refine((value) => value === "" || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: "Informe uma data válida.",
  }),
});

export type DealFormValues = z.infer<typeof dealSchema>;
