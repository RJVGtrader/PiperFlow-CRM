"use client";

import * as React from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { AlertCircle, Plus, X } from "lucide-react";

import { DealCardContent } from "@/components/kanban/deal-card";
import { DealFormSheet } from "@/components/kanban/deal-form-sheet";
import { dealStages } from "@/components/kanban/deal-stage";
import { KanbanColumn } from "@/components/kanban/kanban-column";
import { Button } from "@/components/ui/button";
import { moveDealStage } from "@/lib/deals/actions";
import { compareDueDate } from "@/lib/metrics";
import type { Deal, DealStage } from "@/types/deal";
import type { Lead, LeadOwnerOption } from "@/types/lead";

interface PipelineBoardProps {
  initialDeals: Deal[];
  leads: Lead[];
  owners: LeadOwnerOption[];
}

export function PipelineBoard({ initialDeals, leads, owners }: PipelineBoardProps) {
  const [deals, setDeals] = React.useState(initialDeals);
  const [activeDeal, setActiveDeal] = React.useState<Deal | null>(null);
  const [editingDeal, setEditingDeal] = React.useState<Deal | null>(null);
  const [moveError, setMoveError] = React.useState<string | null>(null);

  // Dados novos do servidor (criação, edição, revalidação após mover) substituem o estado local.
  React.useEffect(() => {
    setDeals(initialDeals);
  }, [initialDeals]);

  const leadsById = React.useMemo(() => new Map(leads.map((lead) => [lead.id, lead])), [leads]);

  const dealsByStage = React.useMemo(() => {
    const grouped = new Map<DealStage, Deal[]>(dealStages.map((stage) => [stage, []]));
    for (const deal of deals) {
      grouped.get(deal.stage)?.push(deal);
    }
    // A ordem dentro da coluna não é persistida: segue o prazo (sem prazo no fim).
    grouped.forEach((stageDeals) => stageDeals.sort(compareDueDate));
    return grouped;
  }, [deals]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function getContainerId(id: string): DealStage | undefined {
    if ((dealStages as string[]).includes(id)) return id as DealStage;
    return deals.find((deal) => deal.id === id)?.stage;
  }

  function handleDragStart(event: DragStartEvent) {
    const deal = deals.find((d) => d.id === event.active.id);
    setActiveDeal(deal ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveDeal(null);
    if (!over) return;

    const activeDealItem = deals.find((deal) => deal.id === active.id);
    if (!activeDealItem) return;

    const overContainer = getContainerId(String(over.id));
    if (!overContainer) return;

    if (activeDealItem.stage === overContainer) return;

    const dealId = activeDealItem.id;
    const previousStage = activeDealItem.stage;
    const nextStage = overContainer;

    // Atualização otimista: o card muda de coluna na hora e o servidor confirma depois.
    setMoveError(null);
    setDeals((prev) =>
      prev.map((deal) => (deal.id === dealId ? { ...deal, stage: nextStage } : deal))
    );

    void moveDealStage(dealId, nextStage).then((result) => {
      if (result.ok) return;
      // Desfaz só se o card ainda estiver onde o soltamos (não foi movido de novo).
      setDeals((prev) =>
        prev.map((deal) =>
          deal.id === dealId && deal.stage === nextStage ? { ...deal, stage: previousStage } : deal
        )
      );
      setMoveError(result.error);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <DealFormSheet
          leads={leads}
          owners={owners}
          trigger={
            <Button
              variant="brand"
              className="transition-shadow hover:shadow-[0_0_0_4px_rgba(202,255,51,0.18)]"
            >
              <Plus className="size-4" />
              Novo negócio
            </Button>
          }
        />
      </div>

      {moveError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span className="flex-1">{moveError}</span>
          <button
            type="button"
            onClick={() => setMoveError(null)}
            className="rounded-sm opacity-70 transition-opacity hover:opacity-100"
            aria-label="Fechar aviso"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="flex snap-x gap-4 overflow-x-auto pb-4">
          {dealStages.map((stage, index) => (
            <KanbanColumn
              key={stage}
              stage={stage}
              index={index}
              deals={dealsByStage.get(stage) ?? []}
              leadsById={leadsById}
              onCardClick={setEditingDeal}
            />
          ))}
        </div>

        <DragOverlay>
          {activeDeal && (
            <DealCardContent
              deal={activeDeal}
              leadName={leadsById.get(activeDeal.leadId)?.name ?? "Lead removido"}
              className="w-72 rotate-2 shadow-[0_20px_45px_-15px_rgba(0,0,0,0.6)]"
            />
          )}
        </DragOverlay>
      </DndContext>

      <DealFormSheet
        leads={leads}
        owners={owners}
        deal={editingDeal ?? undefined}
        open={editingDeal !== null}
        onOpenChange={(open) => {
          if (!open) setEditingDeal(null);
        }}
      />
    </div>
  );
}
