import { z } from "zod";

export const activityTypeValues = ["ligacao", "email", "reuniao", "nota"] as const;

/**
 * Validação compartilhada entre o formulário (client) e a Server Action.
 * `occurredAt` chega em ISO 8601 (o client converte o horário local antes de enviar).
 */
export const activitySchema = z.object({
  type: z.enum(activityTypeValues),
  description: z
    .string()
    .trim()
    .min(1, "Descreva a atividade.")
    .max(2000, "Use no máximo 2000 caracteres."),
  occurredAt: z.string().datetime({ offset: true, message: "Informe a data e a hora." }),
});

export type ActivityInput = z.infer<typeof activitySchema>;
