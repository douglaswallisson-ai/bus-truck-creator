import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { api } from "./http";
import * as s from "./schemas";

/* Consultas do gestor. O cliente (g) vai em toda chamada e em toda chave de cache: trocar de cliente
 * nunca mostra dado do anterior. Intervalos iguais aos do front web. */
const MIN = 60_000;

/** Dia de hoje em Brasília (AAAA-MM-DD), como o core espera. */
export const hoje = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());

export const posicoes = (g: string) =>
  queryOptions({
    queryKey: ["posicoes", g],
    queryFn: ({ signal }) =>
      api("positions", s.positionsSchema, { query: { group_id: g }, signal }),
    staleTime: MIN / 4,
    refetchInterval: MIN / 2,
  });
export const diaVeiculo = (g: string, id: number | null) =>
  queryOptions({
    queryKey: ["dia", g, id, hoje()],
    queryFn: ({ signal }) =>
      api("tracking/day", s.trackingDaySchema, {
        query: { group_id: g, vehicle_id: id!, date: hoje() },
        signal,
      }),
    enabled: id !== null,
    staleTime: MIN,
    refetchInterval: MIN,
  });
export const resumoFrota = (g: string) =>
  queryOptions({
    queryKey: ["frota-resumo", g],
    queryFn: ({ signal }) =>
      api("fleet-vehicles/summary", s.fleetSummarySchema, { query: { group_id: g }, signal }),
    staleTime: MIN / 2,
    refetchInterval: MIN,
  });
export const listaFrota = (g: string, situation: string, search: string) =>
  infiniteQueryOptions({
    queryKey: ["frota", g, situation, search],
    queryFn: ({ signal, pageParam }) =>
      api("fleet-vehicles", s.fleetListSchema, {
        query: { group_id: g, situation, search, skip: pageParam, limit: 25 },
        signal,
      }),
    initialPageParam: 0,
    getNextPageParam: (u, todas) => {
      const lidos = todas.reduce((n, p) => n + p.items.length, 0);
      return u.items.length > 0 && lidos < u.total ? lidos : undefined;
    },
    staleTime: MIN / 2,
  });
export const desempenhoVeiculo = (g: string, id: number) =>
  queryOptions({
    queryKey: ["desempenho", g, id],
    queryFn: ({ signal }) =>
      api(`fleet-vehicles/${id}/performance`, s.vehiclePerformanceSchema, {
        query: { group_id: g },
        signal,
      }),
    staleTime: 5 * MIN,
  });
export const notaFrota = (g: string) =>
  queryOptions({
    queryKey: ["nota", g],
    queryFn: ({ signal }) =>
      api("fleet-performance/summary", s.fleetScoreSchema, { query: { group_id: g }, signal }),
    staleTime: 5 * MIN,
  });
export const faixasFrota = (g: string) =>
  queryOptions({
    queryKey: ["faixas", g],
    queryFn: ({ signal }) =>
      api("fleet-performance/bands", s.fleetBandsSchema, { query: { group_id: g }, signal }),
    staleTime: 5 * MIN,
  });
export const motoristas = (g: string, dias: number) =>
  infiniteQueryOptions({
    queryKey: ["motoristas", g, dias],
    queryFn: ({ signal, pageParam }) =>
      api("driver-performance", s.rankingSchema, {
        query: { group_id: g, period_days: dias, cursor: pageParam, limit: 25 },
        signal,
      }),
    initialPageParam: "",
    getNextPageParam: (u) => (u.has_more ? (u.next_cursor ?? undefined) : undefined),
    staleTime: 5 * MIN,
  });
export const resumoEventos = (g: string) =>
  queryOptions({
    queryKey: ["eventos-resumo", g, hoje()],
    queryFn: ({ signal }) =>
      api("safety-events/summary", s.eventsSummarySchema, {
        query: { group_id: g, date: hoje() },
        signal,
      }),
    staleTime: MIN / 2,
    refetchInterval: MIN,
  });
export const eventos = (g: string, severity = "") =>
  infiniteQueryOptions({
    queryKey: ["eventos", g, hoje(), severity],
    queryFn: ({ signal, pageParam }) =>
      api("safety-events", s.eventsSchema, {
        query: { group_id: g, date: hoje(), severity, skip: pageParam, limit: 25 },
        signal,
      }),
    initialPageParam: 0,
    getNextPageParam: (u, todas) => {
      const lidos = todas.reduce((n, p) => n + p.items.length, 0);
      return u.items.length > 0 && lidos < u.total ? lidos : undefined;
    },
    staleTime: MIN / 2,
    // com mais páginas abertas, atualizar todas a cada minuto pesaria no core
    refetchInterval: (q) => ((q.state.data?.pages.length ?? 1) > 1 ? false : MIN),
  });
export const marcarVisto = (g: string, id: string) =>
  api(`safety-events/${id}/seen`, s.okSchema, { query: { group_id: g }, post: true });
export const avisarMotorista = (g: string, id: string) =>
  api(`safety-events/${id}/notify-driver`, s.notifySchema, { query: { group_id: g }, post: true });
export const sugestoes = (g: string) =>
  queryOptions({
    queryKey: ["selma-sugestoes", g],
    queryFn: ({ signal }) =>
      api("assistant/suggestions", s.suggestionsSchema, { query: { group_id: g }, signal }),
    staleTime: 5 * MIN,
  });
export const perguntar = (g: string, conversation_id: string | null, text: string) =>
  api("assistant/messages", s.askSchema, {
    query: { group_id: g },
    body: { conversation_id, text },
  });
