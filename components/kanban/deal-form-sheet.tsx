"use client";

import * as React from "react";

import { DealForm } from "@/components/kanban/deal-form";
import { useWorkspace } from "@/components/shell/workspace-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { createDeal, updateDeal } from "@/lib/deals/actions";
import type { DealFormValues } from "@/lib/deals/schema";
import type { Deal, DealStage } from "@/types/deal";
import type { Lead, LeadOwnerOption } from "@/types/lead";

interface DealFormSheetProps {
  leads: Lead[];
  owners: LeadOwnerOption[];
  trigger?: React.ReactNode;
  deal?: Deal;
  defaultStage?: DealStage;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function DealFormSheet({
  leads,
  owners,
  trigger,
  deal,
  defaultStage,
  open,
  onOpenChange,
}: DealFormSheetProps) {
  const { user } = useWorkspace();
  const [internalOpen, setInternalOpen] = React.useState(false);
  const isControlled = open !== undefined;
  const isOpen = isControlled ? open : internalOpen;
  const setIsOpen = isControlled ? (onOpenChange ?? (() => {})) : setInternalOpen;
  const isEditing = Boolean(deal);

  async function handleSubmit(values: DealFormValues) {
    const result = deal ? await updateDeal(deal.id, values) : await createDeal(values);
    if (!result.ok) return result.error;
    // A revalidação da Server Action já traz o board atualizado.
    setIsOpen(false);
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{isEditing ? "Editar negócio" : "Novo negócio"}</SheetTitle>
          <SheetDescription>
            {isEditing
              ? "Atualize as informações do negócio."
              : "Cadastre um novo negócio para acompanhar no pipeline."}
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6">
          {/* Remonta a cada abertura para refletir os dados mais recentes do negócio. */}
          {isOpen && (
            <DealForm
              key={deal?.id ?? "new"}
              leads={leads}
              owners={owners}
              defaultOwnerId={user.id}
              defaultValues={deal}
              defaultStage={defaultStage}
              submitLabel={isEditing ? "Salvar alterações" : "Criar negócio"}
              onSubmit={handleSubmit}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
