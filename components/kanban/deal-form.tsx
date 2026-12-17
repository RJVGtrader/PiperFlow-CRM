"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { dealStageOptions } from "@/components/kanban/deal-stage";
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
import { dealSchema, NO_OWNER, type DealFormValues } from "@/lib/deals/schema";
import type { Deal, DealStage } from "@/types/deal";
import type { Lead, LeadOwnerOption } from "@/types/lead";

export type { DealFormValues };

interface DealFormProps {
  leads: Lead[];
  owners: LeadOwnerOption[];
  /** Responsável sugerido em um negócio novo (o usuário logado). */
  defaultOwnerId?: string;
  defaultValues?: Deal;
  defaultStage?: DealStage;
  submitLabel: string;
  /** Devolve a mensagem de erro do servidor, ou nada em caso de sucesso. */
  onSubmit: (values: DealFormValues) => Promise<string | void>;
}

/** Responsável que já não é membro não pode ser regravado (RLS): cai para "sem responsável". */
function resolveOwnerId(owners: LeadOwnerOption[], ownerId: string | null | undefined) {
  return ownerId && owners.some((owner) => owner.id === ownerId) ? ownerId : NO_OWNER;
}

export function DealForm({
  leads,
  owners,
  defaultOwnerId,
  defaultValues,
  defaultStage,
  submitLabel,
  onSubmit,
}: DealFormProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const form = useForm<DealFormValues>({
    resolver: zodResolver(dealSchema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      value: defaultValues?.value ?? 0,
      leadId: defaultValues?.leadId ?? leads[0]?.id ?? "",
      ownerId: resolveOwnerId(owners, defaultValues ? defaultValues.ownerId : defaultOwnerId),
      stage: defaultValues?.stage ?? defaultStage ?? "novo_lead",
      dueDate: defaultValues?.dueDate ?? "",
    },
  });

  async function handleSubmit(values: DealFormValues) {
    setIsSubmitting(true);
    setError(null);
    const result = await onSubmit(values);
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

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Título do negócio</FormLabel>
              <FormControl>
                <Input placeholder="Ex: Plano Pro anual — Empresa X" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="value"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Valor estimado (R$)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="0.01"
                    placeholder="0"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="dueDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Prazo (opcional)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="leadId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Lead vinculado</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um lead" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {leads.map((lead) => (
                    <SelectItem key={lead.id} value={lead.id}>
                      {[lead.name, lead.company].filter(Boolean).join(" · ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {leads.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Cadastre um lead antes de criar um negócio.
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="ownerId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Responsável</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={NO_OWNER}>Sem responsável</SelectItem>
                    {owners.map((owner) => (
                      <SelectItem key={owner.id} value={owner.id}>
                        {owner.name}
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
            name="stage"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Etapa</FormLabel>
                <Select
                  value={field.value}
                  onValueChange={(value) => field.onChange(value as DealStage)}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {dealStageOptions.map((option) => (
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
        </div>

        <Button
          type="submit"
          variant="brand"
          className="w-full"
          disabled={isSubmitting || leads.length === 0}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Salvando...
            </>
          ) : (
            submitLabel
          )}
        </Button>
      </form>
    </Form>
  );
}
