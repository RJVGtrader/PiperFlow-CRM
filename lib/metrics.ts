import { getDaysUntil } from "@/lib/utils";
import type { Deal, DealStage } from "@/types/deal";
/**
 * Cálculo das métricas do dashboard a partir de contagens de leads e dos negócios
 * já carregados do workspace. Funções puras: a busca fica em lib/dashboard/queries.
 */

const closedStages: DealStage[] = ["fechado_ganho", "fechado_perdido"];

/** Etapas do funil, em ordem. "Fechado Perdido" fica de fora: não é um avanço no funil. */
const funnelStages: DealStage[] = [
  "novo_lead",
  "contato_realizado",
  "proposta_enviada",
  "negociacao",
  "fechado_ganho",
];

export function isOpenDeal(deal: Deal) {
  return !closedStages.includes(deal.stage);
}

export interface DashboardMetrics {
  totalLeads: number;
  qualifiedLeads: number;
  openDeals: number;
  dueThisWeek: number;
  pipelineValue: number;
  averageTicket: number;
  wonDeals: number;
  closedDeals: number;
  /** Ganhos ÷ fechados (0–1), ou null quando ainda não há negócios fechados. */
  conversionRate: number | null;
}

export interface LeadCounts {
  total: number;
  qualified: number;
}

export function getDashboardMetrics(leads: LeadCounts, deals: Deal[]): DashboardMetrics {
  const open = deals.filter(isOpenDeal);
  const won = deals.filter((deal) => deal.stage === "fechado_ganho").length;
  const closed = deals.length - open.length;
  const pipelineValue = open.reduce((sum, deal) => sum + deal.value, 0);

  return {
    totalLeads: leads.total,
    qualifiedLeads: leads.qualified,
    openDeals: open.length,
    dueThisWeek: open.filter((deal) => {
      if (!deal.dueDate) return false;
      const days = getDaysUntil(deal.dueDate);
      return days >= 0 && days <= 7;
    }).length,
    pipelineValue,
    averageTicket: open.length > 0 ? pipelineValue / open.length : 0,
    wonDeals: won,
    closedDeals: closed,
    conversionRate: closed > 0 ? won / closed : null,
  };
}

export interface FunnelStageData {
  stage: DealStage;
  /** Negócios que chegaram pelo menos até esta etapa (base do funil). */
  reached: number;
  /** Negócios parados nesta etapa agora. */
  current: number;
  /** Valor dos negócios parados nesta etapa agora. */
  value: number;
}

export function getFunnelData(deals: Deal[]) {
  const stages: FunnelStageData[] = funnelStages.map((stage, index) => {
    const inStage = deals.filter((deal) => deal.stage === stage);
    return {
      stage,
      reached: deals.filter((deal) => funnelStages.indexOf(deal.stage) >= index).length,
      current: inStage.length,
      value: inStage.reduce((sum, deal) => sum + deal.value, 0),
    };
  });

  return {
    stages,
    lostDeals: deals.filter((deal) => deal.stage === "fechado_perdido").length,
  };
}

/** Ordena pelo prazo (mais atrasado primeiro); negócios sem prazo vão para o fim. */
export function compareDueDate(a: Pick<Deal, "dueDate">, b: Pick<Deal, "dueDate">) {
  if (a.dueDate === b.dueDate) return 0;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  return a.dueDate.localeCompare(b.dueDate);
}

/** Negócios abertos de um responsável com prazo, do mais próximo (ou mais atrasado) ao mais distante. */
export function getUpcomingDeals(deals: Deal[], ownerId: string, limit = 6) {
  return deals
    .filter((deal) => isOpenDeal(deal) && deal.dueDate && deal.ownerId === ownerId)
    .sort(compareDueDate)
    .slice(0, limit);
}
