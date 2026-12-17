"use client";

import * as React from "react";

import { ActivityForm } from "@/components/leads/activity-form";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { createActivity } from "@/lib/activities/actions";
import type { ActivityInput } from "@/lib/activities/schema";

interface ActivityFormSheetProps {
  leadId: string;
  leadName: string;
  trigger: React.ReactNode;
}

export function ActivityFormSheet({ leadId, leadName, trigger }: ActivityFormSheetProps) {
  const [open, setOpen] = React.useState(false);

  async function handleSubmit(values: ActivityInput) {
    const result = await createActivity(leadId, values);
    if (!result.ok) return result.error;
    // A revalidação da Server Action já traz a timeline atualizada.
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Registrar atividade</SheetTitle>
          <SheetDescription>
            Ligação, e-mail, reunião ou nota com {leadName}. Fica na timeline do lead.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6">
          {/* Remonta a cada abertura: formulário limpo e "agora" atualizado. */}
          {open && <ActivityForm onSubmit={handleSubmit} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
