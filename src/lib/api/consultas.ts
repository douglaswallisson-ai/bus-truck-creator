import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { api, apiArquivo } from "./http";
import { dia, nomeVeiculo } from "./formato";
import type { Ferramenta } from "./ferramentas";
import * as s from "./schemas";

/* Consultas do gestor. O cliente (g) vai em toda chamada e em toda chave de cache: trocar de cliente
 * nunca mostra dado do anterior. Intervalos iguais aos do front web. */
const MIN = 60_000;

export const hoje = () => dia();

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
export const motorista = (g: string, id: number) =>
  queryOptions({
    queryKey: ["motorista", g, id],
    queryFn: ({ signal }) =>
      api(`drivers/${id}`, s.driverSchema, { query: { group_id: g }, signal }),
    staleTime: 5 * MIN,
  });
export const desempenhoMotorista = (g: string, id: number, dias: number) =>
  queryOptions({
    queryKey: ["motorista-desempenho", g, id, dias],
    queryFn: ({ signal }) =>
      api(`driver-performance/${id}`, s.driverPerformanceSchema, {
        query: { group_id: g, period_days: dias },
        signal,
      }),
    staleTime: 5 * MIN,
  });
/** Eventos de hoje de um motorista: só os mais recentes. */
export const eventosMotorista = (g: string, id: number) =>
  queryOptions({
    queryKey: ["eventos-motorista", g, id, hoje()],
    queryFn: ({ signal }) =>
      api("safety-events", s.eventsSchema, {
        query: { group_id: g, date: hoje(), driver_id: id, limit: 25 },
        signal,
      }),
    staleTime: MIN,
  });
export const jornadas = (g: string, date: string) =>
  queryOptions({
    queryKey: ["jornadas", g, date],
    queryFn: ({ signal }) =>
      api("driver-journeys", s.jornadasSchema, { query: { group_id: g, date }, signal }),
    staleTime: 5 * MIN,
  });
export const escala = (g: string, date: string) =>
  queryOptions({
    queryKey: ["escala", g, date],
    queryFn: ({ signal }) =>
      api("driver-schedules", s.escalaSchema, { query: { group_id: g, date }, signal }),
    staleTime: 5 * MIN,
  });
export const espelho = (g: string, id: number, start: string, end: string) =>
  queryOptions({
    queryKey: ["espelho", g, id, start, end],
    queryFn: ({ signal }) =>
      api("driver-timesheets", s.espelhoSchema, {
        query: { group_id: g, driver_id: id, start, end },
        signal,
      }),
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

/** Ferramentas que o usuário tem liberadas: a mesma lista que monta o menu do sistema web. */
export const menu = () =>
  queryOptions({
    queryKey: ["menu"],
    queryFn: async ({ signal }) => {
      const m = await api("me/tools", s.menuSchema, { signal });
      return [...m.top_level, ...m.global_tools, ...m.categories.flatMap((x) => x.tools)].map(
        (t) => t.slug,
      );
    },
    staleTime: 5 * MIN,
  });
export const ferramenta = (g: string, nome: string, f: Ferramenta, unidade: number | null) =>
  infiniteQueryOptions({
    queryKey: ["ferramenta", g, nome, hoje(), unidade],
    queryFn: ({ signal, pageParam }) => f.buscar(g, pageParam, signal, unidade),
    initialPageParam: "",
    getNextPageParam: (u) => u.proxima,
    staleTime: MIN,
  });
export const resumoFerramenta = (g: string, nome: string, f: Ferramenta) =>
  queryOptions({
    queryKey: ["ferramenta-resumo", g, nome, hoje()],
    queryFn: ({ signal }) => f.resumo!(g, signal),
    enabled: !!f.resumo,
    staleTime: MIN,
  });
/** Plano de ação do mês mais novo com dado. `null` = cliente sem o painel ou sem carga. */
export const planoAcao = (g: string) =>
  queryOptions({
    queryKey: ["plano", g, hoje()],
    queryFn: async ({ signal }) => {
      const { meses } = await api("ai-fleet/meses", s.planoMesesSchema, {
        query: { group_id: g },
        signal,
      });
      const mes = meses.find((m) => m.dias_com_dado > 0);
      if (!mes) return null;
      return api("ai-fleet/painel", s.planoSchema, {
        query: { group_id: g, inicio: mes.inicio, fim: mes.fim },
        signal,
      });
    },
    staleTime: 10 * MIN,
  });

/** Relatórios que o usuário tem liberados neste cliente. */
export const catalogo = (g: string) =>
  queryOptions({
    queryKey: ["relatorios", g],
    queryFn: ({ signal }) =>
      api("reports/catalog", s.catalogoSchema, { query: { group_id: g }, signal }),
    staleTime: 5 * MIN,
  });
export const relatorio = (g: string, slug: string) =>
  queryOptions({
    queryKey: ["relatorio", g, slug],
    queryFn: ({ signal }) =>
      api(`reports/${slug}/definition`, s.relatorioSchema, { query: { group_id: g }, signal }),
    staleTime: 5 * MIN,
  });
/** `vez` muda a cada "Gerar relatório", para buscar de novo mesmo com os mesmos filtros. */
export const linhasRelatorio = (
  g: string,
  slug: string,
  filtros: Record<string, string>,
  vez: number,
) =>
  infiniteQueryOptions({
    queryKey: ["relatorio-linhas", g, slug, filtros, vez],
    queryFn: ({ signal, pageParam }) =>
      api(`reports/${slug}/rows`, s.linhasRelatorioSchema, {
        query: { ...filtros, group_id: g, limit: 25, cursor: pageParam },
        signal,
      }),
    initialPageParam: "",
    getNextPageParam: (u) => u.next_cursor ?? undefined,
    staleTime: MIN,
  });
export const arquivoRelatorio = (
  g: string,
  slug: string,
  filtros: Record<string, string>,
  format: string,
) => apiArquivo(`reports/${slug}/export`, { query: { ...filtros, group_id: g, format } });
/** Veículos ou motoristas do cliente, para escolher num filtro. */
export const escolhas = (g: string, tipo: "vehicles" | "drivers") =>
  queryOptions({
    queryKey: ["escolhas", g, tipo],
    queryFn: async ({ signal }) => {
      const r = await api(tipo, s.escolhasSchema, { query: { group_id: g, limit: 5000 }, signal });
      return r.data.map((x) => ({
        id: x.id,
        nome:
          tipo === "drivers"
            ? [x.name?.trim() || `Motorista ${x.id}`, x.matricula].filter(Boolean).join(" · ")
            : nomeVeiculo({ id: x.id, plate: x.label, description: x.label2 }),
      }));
    },
    staleTime: 5 * MIN,
  });
