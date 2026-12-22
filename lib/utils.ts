import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(isoDate: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00`));
}

/** Fuso de referência do produto: "hoje", "atrasado" e horários seguem Brasília. */
export const APP_TIME_ZONE = "America/Sao_Paulo";

/** Data de hoje (YYYY-MM-DD) em Brasília, igual no servidor (UTC na Vercel) e no navegador. */
export function getTodayIso() {
  // en-CA formata como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: APP_TIME_ZONE }).format(new Date());
}

/** Dias corridos de hoje (em Brasília) até a data YYYY-MM-DD (negativo = já passou). */
export function getDaysUntil(isoDate: string) {
  const toUtcDay = (value: string) => {
    const [year, month, day] = value.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((toUtcDay(isoDate) - toUtcDay(getTodayIso())) / 86_400_000);
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/**
 * Data e hora de um timestamp ISO (ex.: atividades). Fuso fixo de Brasília: o
 * render acontece no servidor (UTC na Vercel) e precisa bater com o navegador.
 */
export function formatDateTime(isoTimestamp: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: APP_TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoTimestamp));
}
