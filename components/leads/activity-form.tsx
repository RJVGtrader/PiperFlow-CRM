"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { activitySchema, type ActivityInput } from "@/lib/activities/schema";
import type { ActivityType } from "@/types/activity";

const activityTypeOptions: { value: ActivityType; label: string }[] = [
  { value: "ligacao", label: "Ligação" },
  { value: "email", label: "E-mail" },
  { value: "reuniao", label: "Reunião" },
  { value: "nota", label: "Nota" },
];

/** No formulário a data é local (datetime-local); vira ISO só no envio. */
const activityFormSchema = activitySchema.omit({ occurredAt: true }).extend({
  occurredAtLocal: z
    .string()
    .min(1, "Informe a data e a hora.")
    .refine((value) => !Number.isNaN(new Date(value).getTime()), "Informe uma data válida."),
});

type ActivityFormValues = z.infer<typeof activityFormSchema>;

/** "Agora" no formato do input datetime-local (YYYY-MM-DDTHH:mm, horário local). */
function nowLocal() {
  const now = new Date();
  now.setSeconds(0, 0);
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

interface ActivityFormProps {
  /** Devolve a mensagem de erro do servidor, ou nada em caso de sucesso. */
  onSubmit: (values: ActivityInput) => Promise<string | void>;
}

export function ActivityForm({ onSubmit }: ActivityFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const form = useForm<ActivityFormValues>({
    resolver: zodResolver(activityFormSchema),
    defaultValues: { type: "ligacao", description: "", occurredAtLocal: nowLocal() },
  });

  async function handleSubmit({ occurredAtLocal, ...values }: ActivityFormValues) {
    setIsSubmitting(true);
    setError(null);
    const result = await onSubmit({
      ...values,
      occurredAt: new Date(occurredAtLocal).toISOString(),
    });
    if (result) setError(result);
    setIsSubmitting(false);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Tipo</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {activityTypeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="occurredAtLocal"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Data e hora</FormLabel>
                <FormControl>
                  <Input type="datetime-local" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descrição</FormLabel>
              <FormControl>
                <Textarea
                  rows={5}
                  placeholder="Ex: Ligação de follow-up; cliente pediu proposta até sexta."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" variant="brand" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Salvando...
            </>
          ) : (
            "Registrar atividade"
          )}
        </Button>
      </form>
    </Form>
  );
}
