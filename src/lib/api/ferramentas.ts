import { z } from "zod";
import { api } from "./http";
import { dia, hora, n1, nomeVeiculo } from "./formato";
import { groupsSchema } from "./schemas";

/* Ferramentas do "Mais" ligadas ao ss-fleet-core: uma definição por ferramenta, uma tela só
 * (components/ferramentas-real.tsx). Tudo é leitura; cadastro e edição continuam no sistema web.
 * Situação, prazo, nota e posição vêm prontos do core: aqui só se escolhe o que mostrar.
 * Os contratos guardam só os campos usados: CPF, e-mail e endereço são descartados na leitura. */

export type Kpi = [rotulo: string, valor: string, unidade?: string];
export type Etiqueta = { label: string; tone: string };
export type Linha = {
  id: string | number;
  t: string;
  s?: string;
  v?: string;
  u?: string;
  tag?: Etiqueta | null | false | undefined;
  /** Abre o painel deste veículo. */
  veiculo?: number | null;
};
export type Pagina = {
  linhas: Linha[];
  kpis?: Kpi[];
  nota?: string | null;
  total?: number | null;
  /** O core mostra uma unidade por vez: a que veio e as que dá para escolher. */
  unidades?: { atual: number | null; opcoes: { id: number; name: string }[] };
  /** Posição da próxima página; sem ela, veio tudo. */
  proxima?: string;
};
export type Ferramenta = {
  /** Nome da ferramenta no menu do core (GET /me/tools): sem ele, o usuário não a vê. */
  slug: string;
  sub?: string;
  vazio: string;
  /** Lista inteira de uma vez: dá para procurar no aparelho. */
  inteira: boolean;
  buscar: (
    g: string,
    pagina: string,
    signal: AbortSignal,
    unidade: number | null,
  ) => Promise<Pagina>;
  resumo?: (g: string, signal: AbortSignal) => Promise<Kpi[]>;
};

const num = z.number().nullish();
const txt = z.string().nullish();
/** Valor em dinheiro ou litro: alguns módulos do core mandam o decimal como texto. */
const dec = z
  .union([z.number(), z.string()])
  .nullish()
  .transform((v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v)));
const ref = z.object({ id: num, name: txt }).nullish();
const tagS = z.object({ label: z.string(), tone: z.string() });
const veic = z.object({ id: num, plate: txt, description: txt });
const lista = <T extends z.ZodTypeAny>(item: T) => z.object({ items: z.array(item), total: num });

const junta = (...p: (string | null | undefined | false)[]) => p.filter(Boolean).join(" · ");
const reais = (v: number | null | undefined) =>
  v == null
    ? "—"
    : v.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
        // Valor alto sem centavos, para caber no celular.
        ...(Math.abs(v) >= 100_000 ? { maximumFractionDigits: 0 } : {}),
      });
const conta = (n: number, um: string, varios: string) => `${n1(n, 0)} ${n === 1 ? um : varios}`;
const horas = (min: number) => `${Math.floor(min / 60)}h${String(min % 60).padStart(2, "0")}`;

type Definicao<S extends z.ZodTypeAny> = {
  slug: string;
  sub?: string;
  caminho: string;
  query?: () => Record<string, string | number>;
  schema: S;
  linhas: (d: z.output<S>) => Linha[];
  kpis?: (d: z.output<S>) => Kpi[];
  nota?: (d: z.output<S>) => string | null | undefined;
  /** "skip" ou "cursor": o core devolve em páginas deste tamanho. */
  pagina?: ["skip" | "cursor", number];
  unidades?: (d: z.output<S>) => NonNullable<Pagina["unidades"]>;
  vazio?: string;
  resumo?: Ferramenta["resumo"];
};

function ferramenta<S extends z.ZodTypeAny>(d: Definicao<S>): Ferramenta {
  const [modo, limite] = d.pagina ?? [];
  return {
    slug: d.slug,
    vazio: d.vazio ?? "Nada cadastrado para este cliente.",
    inteira: !modo,
    ...(d.sub ? { sub: d.sub } : {}),
    ...(d.resumo ? { resumo: d.resumo } : {}),
    async buscar(g, pagina, signal, unidade) {
      const r: z.output<S> = await api(d.caminho, d.schema, {
        query: {
          group_id: g,
          ...d.query?.(),
          ...(unidade != null ? { subgroup_id: unidade } : {}),
          ...(modo ? { [modo]: pagina, limit: limite } : {}),
        },
        signal,
      });
      const linhas = d.linhas(r);
      const { total, next_cursor } = r as { total?: number | null; next_cursor?: string | null };
      const lidas = Number(pagina || 0) + linhas.length;
      const tem = total != null ? lidas < total : linhas.length === limite;
      const proxima =
        modo === "cursor"
          ? (next_cursor ?? undefined)
          : modo === "skip" && linhas.length > 0 && tem
            ? String(lidas)
            : undefined;
      return {
        linhas,
        ...(d.kpis ? { kpis: d.kpis(r) } : {}),
        ...(d.unidades ? { unidades: d.unidades(r) } : {}),
        nota: d.nota?.(r) ?? null,
        total: total ?? null,
        ...(proxima ? { proxima } : {}),
      };
    },
  };
}
const resumo =
  <S extends z.ZodTypeAny>(
    caminho: string,
    schema: S,
    kpis: (d: z.output<S>) => Kpi[],
    query?: () => Record<string, string | number>,
  ): NonNullable<Ferramenta["resumo"]> =>
  async (g, signal) =>
    kpis(await api(caminho, schema, { query: { group_id: g, ...query?.() }, signal }));

/* ── Pessoas ── */
const motoristas = ferramenta({
  slug: "pessoas.motoristas",
  caminho: "drivers",
  pagina: ["cursor", 50],
  schema: z.object({
    data: z.array(
      z.object({
        id: z.number(),
        name: txt,
        function_name: txt,
        subgroup_label: txt,
        cnh_status: txt,
      }),
    ),
    next_cursor: txt,
  }),
  linhas: (d) =>
    d.data.map((m) => ({
      id: m.id,
      t: m.name || `Motorista ${m.id}`,
      s: junta(m.function_name, m.subgroup_label),
      tag:
        m.cnh_status === "expired"
          ? { label: "CNH vencida", tone: "bad" }
          : m.cnh_status === "expiring" && { label: "CNH vencendo", tone: "warn" },
    })),
});
const jornada = ferramenta({
  slug: "pessoas.jornada-escala-ponto",
  sub: "Jornadas de ontem",
  caminho: "driver-journeys",
  query: () => ({ date: dia(-1) }),
  schema: z.object({
    rules: z.object({ text: z.string() }),
    summary: z.object({
      drivers_with_journey: num,
      with_infraction: num,
      overtime_minutes: num,
      to_review: num,
    }),
    items: z.array(
      z.object({
        journey_id: z.union([z.string(), z.number()]),
        driver: z.object({ id: num, name: txt }),
        start: txt,
        end: txt,
        journey_minutes: z.number(),
        driving_minutes: z.number(),
        status: tagS,
      }),
    ),
  }),
  kpis: (d) => [
    ["Motoristas com jornada", n1(d.summary.drivers_with_journey, 0)],
    ["Com infração", n1(d.summary.with_infraction, 0)],
    ["Horas extras", d.summary.overtime_minutes == null ? "—" : horas(d.summary.overtime_minutes)],
    ["A conferir", n1(d.summary.to_review, 0)],
  ],
  nota: (d) => d.rules.text,
  linhas: (d) =>
    d.items.map((j) => ({
      id: j.journey_id,
      t: j.driver.name || "Motorista sem nome",
      s: `${hora(j.start)} a ${hora(j.end)} · dirigindo ${horas(j.driving_minutes)}`,
      v: horas(j.journey_minutes),
      tag: j.status,
    })),
  vazio: "Nenhuma jornada apurada ontem.",
});
const premiacao = ferramenta({
  slug: "pessoas.premiacao",
  sub: "Mês anterior",
  caminho: "driver-rewards",
  schema: z.object({
    summary: z.object({
      total_balance: num,
      awarded_count: num,
      approved_count: num,
      drivers_in_period: num,
    }),
    rule_notice: txt,
    items: z.array(
      z.object({
        rank: num,
        driver_id: z.number(),
        name: txt,
        score: num,
        km: num,
        status: tagS,
        balance: num,
      }),
    ),
  }),
  kpis: (d) => [
    ["Saldo total", n1(d.summary.total_balance, 2)],
    ["Premiados", n1(d.summary.awarded_count, 0)],
    ["Aprovados", n1(d.summary.approved_count, 0)],
    ["Motoristas no período", n1(d.summary.drivers_in_period, 0)],
  ],
  nota: (d) => d.rule_notice,
  linhas: (d) =>
    d.items.map((m) => ({
      id: m.driver_id,
      t: junta(m.rank != null && `${m.rank}º`, m.name || `Motorista ${m.driver_id}`),
      s: `Nota ${n1(m.score)} · ${n1(m.km, 0)} km`,
      v: n1(m.balance, 2),
      u: "saldo",
      tag: m.status,
    })),
  vazio: "Nenhum motorista na apuração.",
});
const metas = ferramenta({
  slug: "pessoas.metas-pesos-premiacao",
  caminho: "driver-score-config",
  schema: z.object({
    groups: z.array(
      z.object({
        name: z.string(),
        tone: z.string(),
        indicators: z.array(
          z.object({
            id: z.union([z.string(), z.number()]),
            name: z.string(),
            unit: txt,
            enabled: z.boolean(),
            target: num,
            weight: num,
            varies_by_subgroup: z.boolean().nullish(),
          }),
        ),
      }),
    ),
  }),
  linhas: (d) =>
    d.groups.flatMap((x) =>
      x.indicators.map((i) => ({
        id: i.id,
        t: i.name,
        s: i.enabled
          ? junta(
              x.name,
              `meta ${n1(i.target, 4)} ${i.unit ?? ""}`.trim(),
              i.varies_by_subgroup && "varia por unidade",
            )
          : x.name,
        ...(i.enabled ? { v: n1(i.weight, 4), u: "peso" } : {}),
        tag: i.enabled
          ? { label: "Na nota", tone: x.tone }
          : { label: "Fora da nota", tone: "neutral" },
      })),
    ),
});

/* ── Frota ── */
const benchmark = ferramenta({
  slug: "frota.benchmark",
  sub: "Últimos 30 dias",
  caminho: "fleet-benchmark",
  schema: z.object({
    eligible: z.boolean(),
    reason: txt,
    segment: z.object({ name: z.string() }).nullish(),
    peers_count: num,
    indicators: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        unit: txt,
        decimals: num,
        value: num,
        status: tagS,
        reason: txt,
        comparison: z.object({ position: num, of: num, median: num }).nullish(),
      }),
    ),
  }),
  kpis: (d) => [
    ["Segmento", d.segment?.name ?? "—"],
    ["Empresas comparadas", n1(d.peers_count, 0)],
  ],
  nota: (d) => (d.eligible ? null : d.reason),
  linhas: (d) =>
    d.indicators.map((i) => ({
      id: i.id,
      t: i.name,
      s: i.comparison
        ? `${n1(i.comparison.position, 0)}º de ${n1(i.comparison.of, 0)} · mediana ${n1(i.comparison.median, i.decimals ?? 1)}`
        : (i.reason ?? ""),
      v: n1(i.value, i.decimals ?? 1),
      u: i.unit ?? "",
      tag: i.status,
    })),
  vazio: "Sem comparação para este cliente.",
});
const hardware = ferramenta({
  slug: "frota.hardware",
  caminho: "fleet-hardware",
  pagina: ["skip", 25],
  schema: lista(
    z.object({
      id: z.number(),
      identifier: txt,
      model: txt,
      vehicle: veic.nullish(),
      last_communication_at: txt,
      communication: tagS,
    }),
  ),
  resumo: resumo(
    "fleet-hardware/summary",
    z.object({ total: num, communicating: num, delayed: num, no_signal: num, never: num }),
    (d) => [
      ["Comunicando", n1(d.communicating, 0)],
      ["Atrasados", n1(d.delayed, 0)],
      ["Sem sinal", n1(d.no_signal, 0)],
      ["Destes, nunca comunicaram", n1(d.never, 0)],
    ],
  ),
  linhas: (d) =>
    d.items.map((h) => ({
      id: h.id,
      t: h.vehicle ? nomeVeiculo(h.vehicle) : "Sem veículo",
      s: junta(
        h.model,
        h.identifier,
        h.last_communication_at && `último sinal ${hora(h.last_communication_at)}`,
      ),
      tag: h.communication,
      veiculo: h.vehicle?.id ?? null,
    })),
});
const combustivel = ferramenta({
  slug: "frota.combustivel",
  sub: "Últimos 30 dias",
  caminho: "fuel/overview",
  query: () => ({ start_date: `${dia(-29)}T00:00:00`, end_date: `${dia(1)}T00:00:00` }),
  pagina: ["cursor", 25],
  schema: z.object({
    totals: z.object({ spent: dec, liters: dec, km_per_liter: dec, cost_per_km: dec }),
    data: z.array(
      z.object({
        unit: z.object({ id: z.number(), label: txt, label2: txt }),
        supplies: z.number(),
        liters: dec,
        spent: dec,
        km_per_liter: dec,
        consumption_status: txt,
      }),
    ),
    next_cursor: txt,
  }),
  kpis: (d) => [
    ["Gasto", reais(d.totals.spent)],
    ["Abastecido", n1(d.totals.liters, 0), "L"],
    ["Consumo", n1(d.totals.km_per_liter, 2), "km/L"],
    ["Custo por km", reais(d.totals.cost_per_km)],
  ],
  linhas: (d) =>
    d.data.map((v) => ({
      id: v.unit.id,
      t: junta(v.unit.label, v.unit.label2) || `Veículo ${v.unit.id}`,
      s: junta(
        conta(v.supplies, "abastecimento", "abastecimentos"),
        `${n1(v.liters, 0)} L`,
        reais(v.spent),
      ),
      v: n1(v.km_per_liter, 2),
      u: "km/L",
      tag:
        v.consumption_status === "below"
          ? { label: "Abaixo do esperado", tone: "bad" }
          : v.consumption_status === "above" && { label: "Acima do esperado", tone: "warn" },
      veiculo: v.unit.id,
    })),
  vazio: "Nenhum abastecimento no período.",
});
const multas = ferramenta({
  slug: "pessoas.multas",
  caminho: "fines/board",
  query: () => ({ limit: 100 }),
  schema: z.object({
    total: num,
    columns: z.array(
      z.object({
        id: z.string(),
        label: z.string(),
        tone: z.string(),
        items: z.array(
          z.object({
            id: z.number(),
            vehicle: veic,
            driver: z.object({ name: txt }).nullish(),
            occurred_at: txt,
            description: txt,
            amount: dec,
            payment_deadline: z.object({ days_left: z.number(), urgent: z.boolean() }).nullish(),
          }),
        ),
      }),
    ),
  }),
  resumo: resumo(
    "fines/summary",
    z.object({ registered: num, deadline_soon: num, open_amount: dec, open_points: num }),
    (d) => [
      ["Registradas", n1(d.registered, 0)],
      ["Prazo perto", n1(d.deadline_soon, 0)],
      ["Valor em aberto", reais(d.open_amount)],
      ["Pontos em aberto", n1(d.open_points, 0)],
    ],
  ),
  nota: (d) =>
    (d.total ?? 0) > d.columns.reduce((n, x) => n + x.items.length, 0)
      ? `São ${n1(d.total, 0)} multas; aqui estão as 100 primeiras de cada etapa.`
      : null,
  linhas: (d) =>
    d.columns.flatMap((col) =>
      col.items.map((m) => ({
        id: m.id,
        t: nomeVeiculo(m.vehicle),
        s: junta(m.description, hora(m.occurred_at), m.driver?.name),
        v: reais(m.amount),
        tag: { label: col.label, tone: col.tone },
        veiculo: m.vehicle.id ?? null,
      })),
    ),
  vazio: "Nenhuma multa registrada.",
});

/* ── Urbano e Fretamento ── */
/* Sem unidade escolhida, os painéis sinóticos do core trazem só uma: a tela diz qual e deixa trocar. */
const unidadeS = {
  unit: ref,
  filters: z.object({ subgroups: z.array(z.object({ id: z.number(), name: z.string() })) }),
};
const porUnidade = (d: z.output<z.ZodObject<typeof unidadeS>>) => ({
  atual: d.unit?.id ?? null,
  opcoes: d.filters.subgroups,
});
const sinotico = ferramenta({
  slug: "urbano.painel-sinotico",
  sub: "Linhas agora",
  caminho: "synoptic/urban",
  unidades: porUnidade,
  schema: z.object({
    ...unidadeS,
    lines: z.array(
      z.object({
        id: z.number(),
        number: txt,
        name: txt,
        subgroup: ref,
        vehicles: z.number(),
        off_route: z.number(),
      }),
    ),
  }),
  linhas: (d) =>
    d.lines.map((l) => ({
      id: l.id,
      t: junta(l.number, l.name),
      s: l.subgroup?.name ?? "",
      v: n1(l.vehicles, 0),
      u: "veículos",
      tag: l.off_route > 0 && { label: `${l.off_route} fora da rota`, tone: "bad" },
    })),
  vazio: "Nenhuma linha urbana nesta unidade.",
});
const SITUACAO_VIAGEM: Record<string, Etiqueta> = {
  no_vehicle: { label: "Sem veículo", tone: "bad" },
  overlap: { label: "Conflito de horário", tone: "bad" },
  pending: { label: "Com pendência", tone: "warn" },
  suspended: { label: "Suspensa", tone: "neutral" },
};
const viagens = ferramenta({
  slug: "urbano.gestao-viagens",
  caminho: "bus-trips",
  pagina: ["cursor", 25],
  schema: z.object({
    total: num,
    next_cursor: txt,
    items: z.array(
      z.object({
        id: z.number(),
        line: txt,
        tag: txt,
        start: txt,
        end: txt,
        vehicle: veic.nullish(),
        situation: z.string(),
      }),
    ),
  }),
  resumo: resumo(
    "bus-trips/overview",
    z.object({ trips: num, no_vehicle: num, overlap: num, no_driver: num }),
    (d) => [
      ["Viagens", n1(d.trips, 0)],
      ["Sem veículo", n1(d.no_vehicle, 0)],
      ["Sem motorista (saídas em 7 dias)", n1(d.no_driver, 0)],
      ["Conflito de horário", n1(d.overlap, 0)],
    ],
  ),
  linhas: (d) =>
    d.items.map((v) => ({
      id: v.id,
      t: junta(v.line, v.tag),
      s: junta(
        v.start && `${v.start.slice(0, 5)}${v.end ? ` a ${v.end.slice(0, 5)}` : ""}`,
        v.vehicle && nomeVeiculo(v.vehicle),
      ),
      tag: SITUACAO_VIAGEM[v.situation],
    })),
});
const gruposLinhas = (slug: string) =>
  ferramenta({
    slug,
    caminho: "bus-line-groups",
    schema: lista(
      z.object({ id: z.number(), name: z.string(), subgroup: txt, line_ids: z.array(z.number()) }),
    ),
    linhas: (d) =>
      d.items.map((x) => ({
        id: x.id,
        t: x.name,
        s: x.subgroup ?? "",
        v: n1(x.line_ids.length, 0),
        u: "linhas",
      })),
  });
const fretamento = ferramenta({
  slug: "fretamento.painel-sinotico",
  sub: "Viagens de hoje",
  caminho: "synoptic/charter",
  unidades: porUnidade,
  schema: z.object({
    ...unidadeS,
    summary: z
      .object({ in_progress: num, late: num, at_risk: num, not_started: num, finished: num })
      .nullish(),
    items: z.array(
      z.object({
        id: z.number(),
        line: z.object({ number: txt, name: txt }),
        kind: txt,
        vehicle: veic.nullish(),
        scheduled_start: txt,
        scheduled_end: txt,
        verdict: z.object({ tone: z.string(), title: z.string() }),
        occupancy: z.object({ boarded: num, capacity: num }).nullish(),
      }),
    ),
  }),
  kpis: (d) =>
    d.summary
      ? [
          ["Em andamento", n1(d.summary.in_progress, 0)],
          ["Atrasadas", n1(d.summary.late, 0)],
          ["Em risco", n1(d.summary.at_risk, 0)],
          ["Concluídas", n1(d.summary.finished, 0)],
        ]
      : [],
  linhas: (d) =>
    d.items.map((v) => ({
      id: v.id,
      t: junta(v.line.number, v.line.name),
      s: junta(
        `${hora(v.scheduled_start)} a ${hora(v.scheduled_end)}`,
        v.kind === "entrada" ? "entrada" : v.kind === "saida" && "saída",
        v.vehicle && nomeVeiculo(v.vehicle),
      ),
      ...(v.occupancy
        ? {
            v: `${n1(v.occupancy.boarded, 0)}${v.occupancy.capacity != null ? `/${v.occupancy.capacity}` : ""}`,
            u: "embarcados",
          }
        : {}),
      tag: { label: v.verdict.title, tone: v.verdict.tone },
      veiculo: v.vehicle?.id ?? null,
    })),
  vazio: "Nenhuma viagem de fretamento hoje nesta unidade.",
});
const SITUACAO_PASSAGEIRO: Record<string, Etiqueta> = {
  active: { label: "Ativo", tone: "good" },
  away: { label: "Afastado", tone: "warn" },
  inactive: { label: "Inativo", tone: "neutral" },
};
const passageiros = ferramenta({
  slug: "fretamento.cadastro-passageiros",
  caminho: "passengers",
  schema: lista(
    z.object({
      id: z.number(),
      name: txt,
      company: txt,
      shift: txt,
      cost_center: txt,
      situation: z.string(),
    }),
  ),
  linhas: (d) =>
    d.items.map((p) => ({
      id: p.id,
      t: p.name || `Passageiro ${p.id}`,
      s: junta(p.company, p.shift, p.cost_center),
      tag: SITUACAO_PASSAGEIRO[p.situation],
    })),
});
const centrosCusto = ferramenta({
  slug: "fretamento.centros-custo",
  caminho: "cost-centers",
  schema: lista(z.object({ id: z.number(), name: z.string(), line_count: num })),
  linhas: (d) => d.items.map((x) => ({ id: x.id, t: x.name, v: n1(x.line_count, 0), u: "linhas" })),
});
const turnos = ferramenta({
  slug: "fretamento.turnos",
  caminho: "bus-line-shifts",
  schema: lista(
    z.object({ id: z.number(), name: z.string(), trip_count: num, passenger_count: num }),
  ),
  linhas: (d) =>
    d.items.map((x) => ({
      id: x.id,
      t: x.name,
      s: `${n1(x.passenger_count, 0)} passageiros`,
      v: n1(x.trip_count, 0),
      u: "viagens",
    })),
});

/* ── Segurança ── */
const video = ferramenta({
  slug: "videotelemetria.monitor-alertas",
  sub: "Últimos 7 dias",
  caminho: "video-alerts",
  query: () => ({ start: `${dia(-6)}T00:00:00`, end: `${dia(0)}T23:59:59` }),
  pagina: ["cursor", 25],
  schema: z.object({
    next_cursor: txt,
    items: z.array(
      z.object({
        id: z.number(),
        occurred_at: txt,
        vehicle: veic,
        driver: z.object({ name: txt }).nullish(),
        type: z.object({ name: txt }),
        kind_label: txt,
        severity: z.string(),
        audit: z.object({ status: txt }),
        speed: num,
      }),
    ),
  }),
  resumo: resumo(
    "video-alerts/summary",
    z.object({ total: num, not_audited: num, dms: num, adas: num }),
    (d) => [
      ["Alertas", n1(d.total, 0)],
      ["Não auditados", n1(d.not_audited, 0)],
      ["Do motorista (DMS)", n1(d.dms, 0)],
      ["Da via (ADAS)", n1(d.adas, 0)],
    ],
    () => ({ start: `${dia(-6)}T00:00:00`, end: `${dia(0)}T23:59:59` }),
  ),
  linhas: (d) =>
    d.items.map((a) => ({
      id: a.id,
      t: a.type.name || a.kind_label || "Alerta",
      s: junta(nomeVeiculo(a.vehicle), a.driver?.name, hora(a.occurred_at)),
      ...(a.speed != null ? { v: n1(a.speed, 0), u: "km/h" } : {}),
      tag: {
        label: a.audit.status || "Não auditado",
        tone: a.severity === "critical" ? "bad" : a.severity === "warning" ? "warn" : "info",
      },
      veiculo: a.vehicle.id ?? null,
    })),
  vazio: "Nenhum alerta de vídeo no período.",
});

/* ── Manutenção ── */
const manutencao = ferramenta({
  slug: "manutencao.painel",
  sub: "Veículos que pedem ação",
  caminho: "maintenance/preventive",
  query: () => ({ view: "action" }),
  pagina: ["skip", 25],
  schema: lista(
    z.object({
      vehicle: veic,
      items: z.array(z.object({ service: z.string(), situation: tagS, due_text: txt })),
    }),
  ),
  resumo: resumo(
    "maintenance/summary",
    z.object({
      overdue: z.object({ services: num }),
      due_soon: z.object({ services: num }),
      engine_alerts: z.object({ total: num }),
      open_orders: num,
    }),
    (d) => [
      ["Serviços vencidos", n1(d.overdue.services, 0)],
      ["Vencendo", n1(d.due_soon.services, 0)],
      ["Alertas do motor", n1(d.engine_alerts.total, 0)],
      ["Ordens abertas", n1(d.open_orders, 0)],
    ],
  ),
  linhas: (d) =>
    d.items.map((v, i) => ({
      id: v.vehicle.id ?? `sem-${i}`,
      t: nomeVeiculo(v.vehicle),
      s: v.items
        .slice(0, 3)
        .map((x) => [x.service, x.due_text].filter(Boolean).join(": "))
        .join(" · "),
      tag: v.items[0]?.situation,
      veiculo: v.vehicle.id ?? null,
    })),
  vazio: "Nenhum serviço vencido ou vencendo. Alertas do motor ficam em Sinais do motor.",
});
const sinaisMotor = ferramenta({
  slug: "manutencao.sinais-motor",
  sub: "Alertas do motor",
  caminho: "maintenance/alerts",
  schema: z.object({
    window_hours: num,
    items: z.array(
      z.object({
        id: z.string(),
        vehicle: veic,
        title: z.string(),
        level: tagS,
        value: txt,
        detail: txt,
      }),
    ),
  }),
  nota: (d) => (d.window_hours == null ? null : `Leituras das últimas ${d.window_hours} horas.`),
  linhas: (d) =>
    d.items.map((a) => ({
      id: a.id,
      t: junta(a.title, a.value),
      s: junta(nomeVeiculo(a.vehicle), a.detail),
      tag: a.level,
      veiculo: a.vehicle.id ?? null,
    })),
  vazio: "Nenhum alerta do motor agora.",
});
const pneus = ferramenta({
  slug: "manutencao.pneus",
  caminho: "tires",
  schema: lista(
    z.object({
      id: z.number(),
      fire_number: txt,
      brand: txt,
      model: txt,
      size: txt,
      status: tagS,
      life_label: txt,
      km_total: num,
      mounted: z.object({ vehicle: veic, position: z.object({ label: txt }) }).nullish(),
    }),
  ),
  linhas: (d) =>
    d.items.map((p) => ({
      id: p.id,
      t: junta(p.fire_number, [p.brand, p.model].filter(Boolean).join(" ")),
      s: junta(
        p.size,
        p.life_label,
        p.mounted && nomeVeiculo(p.mounted.vehicle),
        p.mounted?.position.label,
      ),
      v: n1(p.km_total, 0),
      u: "km",
      tag: p.status,
    })),
});
const dtc = ferramenta({
  slug: "manutencao.diagnostico-dtc",
  sub: "Códigos ativos",
  caminho: "maintenance/diagnostics/vehicles",
  pagina: ["skip", 25],
  schema: lista(
    z.object({
      vehicle: veic,
      codes_count: num,
      top_urgency: tagS.nullish(),
      codes: z.array(z.object({ code: z.string(), description: txt })),
    }),
  ),
  resumo: resumo(
    "maintenance/diagnostics/summary",
    z.object({ active_codes: num, critical: num, lamp_on: num, to_anticipate: num }),
    (d) => [
      ["Códigos ativos", n1(d.active_codes, 0)],
      ["Críticos", n1(d.critical, 0)],
      ["Luz acesa", n1(d.lamp_on, 0)],
      ["A antecipar", n1(d.to_anticipate, 0)],
    ],
  ),
  linhas: (d) =>
    d.items.map((v, i) => ({
      id: v.vehicle.id ?? `sem-${i}`,
      t: nomeVeiculo(v.vehicle),
      s: v.codes
        .slice(0, 2)
        .map((x) => [x.code, x.description].filter(Boolean).join(" "))
        .join(" · "),
      v: n1(v.codes_count, 0),
      u: "códigos",
      tag: v.top_urgency,
      veiculo: v.vehicle.id ?? null,
    })),
  vazio: "Nenhum código de falha ativo.",
});
const dpf = ferramenta({
  slug: "manutencao.regeneracao-dpf",
  caminho: "maintenance/dpf/vehicles",
  pagina: ["skip", 25],
  schema: lista(
    z.object({
      vehicle: veic,
      soot_load_pct: num,
      read_at: txt,
      status: tagS,
      recommendation: txt,
    }),
  ),
  resumo: resumo(
    "maintenance/dpf/summary",
    z.object({ vehicles_monitored: num, in_progress: num, needed: num, saturated: num }),
    (d) => [
      ["Monitorados", n1(d.vehicles_monitored, 0)],
      ["Regenerando", n1(d.in_progress, 0)],
      ["Precisam regenerar", n1(d.needed, 0)],
      ["Saturados", n1(d.saturated, 0)],
    ],
  ),
  linhas: (d) =>
    d.items.map((v, i) => ({
      id: v.vehicle.id ?? `sem-${i}`,
      t: nomeVeiculo(v.vehicle),
      s: junta(v.recommendation, v.read_at && `leitura ${hora(v.read_at)}`),
      v: n1(v.soot_load_pct, 0),
      u: "% fuligem",
      tag: v.status,
      veiculo: v.vehicle.id ?? null,
    })),
  vazio: "Nenhum veículo com leitura do filtro.",
});

/* ── Gerencial e CO₂ ── */
const kpi = z.object({ value: num });
const gerencial = ferramenta({
  slug: "gerencial",
  sub: "Últimos 30 dias, até ontem",
  caminho: "management/overview",
  query: () => ({ start: dia(-30), end: dia(-1) }),
  schema: z.object({
    kpis: z.object({
      km: kpi,
      consumption_l: kpi,
      km_per_liter: kpi,
      efficiency_pct: kpi,
      idle_engine_pct: kpi,
    }),
    savings: z.object({
      period_cost_brl: num,
      items: z.array(
        z.object({
          id: z.string(),
          label: z.string(),
          time_pct: num,
          limit_pct: num,
          above_limit: z.boolean(),
          savings_brl: num,
          action: txt,
        }),
      ),
    }),
  }),
  kpis: (d) => [
    ["Distância", n1(d.kpis.km.value, 0), "km"],
    ["Combustível", n1(d.kpis.consumption_l.value, 0), "L"],
    ["Consumo", n1(d.kpis.km_per_liter.value, 2), "km/L"],
    ["Eficiência", n1(d.kpis.efficiency_pct.value), "%"],
    ["Motor ligado parado", n1(d.kpis.idle_engine_pct.value), "%"],
    ["Custo do período", reais(d.savings.period_cost_brl)],
  ],
  nota: () => "Abaixo, onde dá para economizar.",
  linhas: (d) =>
    d.savings.items.map((x) => ({
      id: x.id,
      t: x.label,
      s: junta(
        x.time_pct != null && `${n1(x.time_pct)}% do tempo`,
        x.limit_pct != null && `limite ${n1(x.limit_pct)}%`,
        x.action,
      ),
      v: reais(x.savings_brl),
      tag: x.above_limit && { label: "Acima do limite", tone: "bad" },
    })),
  vazio: "Sem economia calculada no período.",
});
const operacional = ferramenta({
  slug: "painel-operacional",
  sub: "Consumo de hoje, por modelo",
  caminho: "operational-panel/today",
  schema: z.object({
    read_at: txt,
    fleet: z.object({ kml: num, vehicles: num, insufficient: z.boolean() }),
    models: z.record(z.object({ kml: num, vehicles: num, insufficient: z.boolean() })),
    indicators: z.object({ cost_per_km: num, speed: num }),
  }),
  kpis: (d) => [
    ["Consumo da frota", n1(d.fleet.kml, 2), "km/L"],
    ["Veículos com dado", n1(d.fleet.vehicles, 0)],
    ["Custo por km", reais(d.indicators.cost_per_km)],
    ["Velocidade média", n1(d.indicators.speed, 0), "km/h"],
  ],
  nota: (d) =>
    [
      d.read_at && `Leitura de ${hora(d.read_at)}.`,
      d.fleet.insufficient && "A frota ainda rodou pouco hoje: o consumo pode mudar bastante.",
    ]
      .filter(Boolean)
      .join(" "),
  linhas: (d) =>
    Object.entries(d.models).map(([nome, m]) => ({
      id: nome,
      t: nome,
      s: m.vehicles == null ? "" : conta(m.vehicles, "veículo", "veículos"),
      v: n1(m.kml, 2),
      u: "km/L",
      tag: m.insufficient && { label: "Pouco dado", tone: "neutral" },
    })),
  vazio: "Sem leitura de consumo hoje.",
});
const co2 = ferramenta({
  slug: "emissao-co2",
  sub: "Últimos 12 meses",
  caminho: "emissions/co2",
  schema: z.object({
    reason: txt,
    co2_emitted_t: num,
    co2_avoided_t: num,
    km_per_liter: num,
    improvement_pct: num,
    months: z.array(
      z.object({
        month: z.string(),
        liters: num,
        km: num,
        km_per_liter: num,
        co2_emitted_t: num,
      }),
    ),
  }),
  kpis: (d) => [
    ["CO₂ emitido", n1(d.co2_emitted_t), "t"],
    ["CO₂ evitado", n1(d.co2_avoided_t), "t"],
    ["Consumo", n1(d.km_per_liter, 2), "km/L"],
    ["Melhora do consumo", n1(d.improvement_pct), "%"],
  ],
  nota: (d) => d.reason,
  linhas: (d) =>
    [...d.months].reverse().map((m) => ({
      id: m.month,
      t: `${m.month.slice(5, 7)}/${m.month.slice(0, 4)}`,
      s: `${n1(m.km, 0)} km · ${n1(m.liters, 0)} L · ${n1(m.km_per_liter, 2)} km/L`,
      v: n1(m.co2_emitted_t),
      u: "t CO₂",
    })),
  vazio: "Sem dado de consumo no período.",
});

/* ── Cadastros (só consulta) ── */
const alarmes = ferramenta({
  slug: "cadastros.alarme",
  caminho: "alarms",
  schema: lista(
    z.object({
      id: z.number(),
      name: z.string(),
      level_label: txt,
      rule_count: num,
      vehicle_count: num,
    }),
  ),
  linhas: (d) =>
    d.items.map((a) => ({
      id: a.id,
      t: a.name,
      s: junta(a.level_label, a.rule_count != null && conta(a.rule_count, "regra", "regras")),
      v: n1(a.vehicle_count, 0),
      u: "veículos",
    })),
});
const postos = ferramenta({
  slug: "cadastros.combustivel",
  sub: "Postos",
  caminho: "fuel/stations",
  pagina: ["cursor", 50],
  schema: z.object({
    total: num,
    next_cursor: txt,
    data: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        company: txt,
        subgroup_name: txt,
        price_per_liter: dec,
      }),
    ),
  }),
  linhas: (d) =>
    d.data.map((p) => ({
      id: p.id,
      t: p.name,
      s: junta(p.company, p.subgroup_name),
      v: reais(p.price_per_liter),
      u: "por litro",
    })),
});
const dispositivos = ferramenta({
  slug: "cadastros.dispositivos",
  caminho: "devices",
  pagina: ["skip", 100],
  schema: z.array(
    z.object({
      id: z.number(),
      identifier: txt,
      model: ref,
      vehicle: z.object({ plate: txt, description: txt }).nullish(),
      installed: z.boolean(),
    }),
  ),
  linhas: (d) =>
    d.map((x) => ({
      id: x.id,
      t: x.identifier || `Dispositivo ${x.id}`,
      s: junta(x.model?.name, x.vehicle?.plate, x.vehicle?.description),
      tag: x.installed ? { label: "Instalado", tone: "good" } : { label: "Livre", tone: "neutral" },
    })),
});
const veiculosS = z.object({
  total: num,
  next_cursor: txt,
  data: z.array(
    z.object({
      id: z.number(),
      label: txt,
      label2: txt,
      model: txt,
      subgroup: ref,
      category: ref,
      tracker: z.object({ identifier: txt, model: txt }).nullish(),
      camera: z.object({ identifier: txt, model: txt }).nullish(),
    }),
  ),
});
const veiculos = ferramenta({
  slug: "cadastros.veiculos",
  caminho: "vehicles",
  pagina: ["cursor", 50],
  schema: veiculosS,
  linhas: (d) =>
    d.data.map((v) => ({
      id: v.id,
      t: junta(v.label, v.label2) || `Veículo ${v.id}`,
      s: junta(v.model, v.category?.name, v.subgroup?.name),
      veiculo: v.id,
    })),
});
const equipamentos = ferramenta({
  slug: "cadastros.equipamentos-veiculo",
  caminho: "vehicles",
  pagina: ["cursor", 50],
  schema: veiculosS,
  linhas: (d) =>
    d.data.map((v) => ({
      id: v.id,
      t: junta(v.label, v.label2) || `Veículo ${v.id}`,
      s: junta(
        v.tracker && `Rastreador ${v.tracker.identifier ?? ""}`,
        v.camera && `Câmera ${v.camera.identifier ?? ""}`,
      ),
      tag: !v.tracker && { label: "Sem rastreador", tone: "warn" },
    })),
});
const unidades = ferramenta({
  slug: "cadastros.subgrupos",
  caminho: "subgroups",
  query: () => ({ include_geral: "false" }),
  pagina: ["skip", 100],
  schema: z.array(
    z.object({ id: z.number(), name: z.string(), company: txt, suspended: z.boolean().nullish() }),
  ),
  linhas: (d) =>
    d.map((x) => ({
      id: x.id,
      t: x.name,
      s: x.company ?? "",
      tag: x.suspended === true && { label: "Suspensa", tone: "neutral" },
    })),
});
const linhasOnibus = ferramenta({
  slug: "cadastros.linhas",
  caminho: "bus-lines",
  schema: lista(
    z.object({
      id: z.number(),
      name: txt,
      description: txt,
      subgroup: txt,
      trip_count: num,
      issue_count: z.number(),
      suspended: z.boolean(),
    }),
  ),
  linhas: (d) =>
    d.items.map((l) => ({
      id: l.id,
      t: junta(l.name, l.description) || `Linha ${l.id}`,
      s: l.subgroup ?? "",
      v: n1(l.trip_count, 0),
      u: "viagens",
      tag: l.suspended
        ? { label: "Suspensa", tone: "neutral" }
        : l.issue_count > 0 && {
            label: conta(l.issue_count, "pendência", "pendências"),
            tone: "warn",
          },
    })),
});
const pontos = ferramenta({
  slug: "cadastros.pontos-cercas",
  caminho: "pois",
  schema: lista(z.object({ id: z.number(), name: z.string(), category: txt, radius_m: num })),
  linhas: (d) =>
    d.items.map((p) => ({
      id: p.id,
      t: p.name,
      s: p.category ?? "",
      v: n1(p.radius_m, 0),
      u: "m de raio",
    })),
});
const cercas = ferramenta({
  slug: "cadastros.cercas-alerta",
  caminho: "fences",
  schema: lista(z.object({ id: z.number(), name: z.string(), category: txt, speed: num })),
  linhas: (d) =>
    d.items.map((x) => ({
      id: x.id,
      t: x.name,
      s: x.category ?? "",
      ...(x.speed ? { v: n1(x.speed, 0), u: "km/h máx." } : {}),
    })),
});
const usuarios = ferramenta({
  slug: "cadastros.usuarios",
  caminho: "users",
  schema: lista(
    z.object({
      id: z.number(),
      name: txt,
      expired: z.boolean().nullish(),
      last_access_at: txt,
      tool_count: num,
    }),
  ),
  linhas: (d) =>
    d.items.map((u) => ({
      id: u.id,
      t: u.name || `Usuário ${u.id}`,
      s: u.last_access_at ? `Último acesso ${hora(u.last_access_at)}` : "Nunca acessou",
      v: n1(u.tool_count, 0),
      u: "ferramentas",
      tag: u.expired === true && { label: "Acesso vencido", tone: "bad" },
    })),
});
const clientes = ferramenta({
  slug: "cadastros.grupos",
  sub: "Clientes que você acessa",
  caminho: "groups",
  query: () => ({ limit: 1000 }),
  schema: groupsSchema,
  linhas: (d) => d.map((x) => ({ id: x.id, t: x.name, s: x.corporate_name ?? "" })),
});
const ajuda = ferramenta({
  slug: "suporte",
  caminho: "support/faq",
  schema: z.object({
    items: z.array(z.object({ id: z.string(), question: z.string(), answer: z.array(z.string()) })),
  }),
  linhas: (d) => d.items.map((x) => ({ id: x.id, t: x.question, s: x.answer.join(" ") })),
  vazio: "Nenhuma pergunta publicada.",
});

/** "Grupo/Ferramenta" do menu Mais. O que não está aqui (nem nos atalhos da tela) segue Beta. */
export const FERRAMENTAS_API: Record<string, Ferramenta> = {
  "Pessoas/Motoristas": motoristas,
  "Pessoas/Jornada, escala e ponto": jornada,
  "Pessoas/Premiação": premiacao,
  "Pessoas/Metas e pesos da premiação": metas,
  "Frota/Benchmark com o mercado": benchmark,
  "Frota/Hardware": hardware,
  "Frota/Combustível": combustivel,
  "Frota/Multas": multas,
  "Urbano/Painel sinótico": sinotico,
  "Urbano/Gestão de viagens": viagens,
  "Urbano/Grupos de linhas": gruposLinhas("urbano.grupos-linhas"),
  "Fretamento/Viagens": fretamento,
  "Fretamento/Cadastro de passageiros": passageiros,
  "Fretamento/Centros de custo": centrosCusto,
  "Fretamento/Turnos": turnos,
  "Segurança/Videotelemetria": video,
  "Manutenção/Painel de manutenção": manutencao,
  "Manutenção/Sinais do motor": sinaisMotor,
  "Manutenção/Pneus": pneus,
  "Manutenção/Diagnóstico (DTC)": dtc,
  "Manutenção/Regeneração (DPF)": dpf,
  "Gerencial/Indicadores": gerencial,
  "Gerencial/Visão operacional": operacional,
  "Cadastros/Alarme": alarmes,
  "Cadastros/Combustível": postos,
  "Cadastros/Dispositivos": dispositivos,
  "Cadastros/Equipamentos por veículo": equipamentos,
  "Cadastros/Garagens": unidades,
  "Cadastros/Grupos": clientes,
  "Cadastros/Linhas": linhasOnibus,
  "Cadastros/Pontos e cercas": pontos,
  "Cadastros/Cercas com alerta": cercas,
  "Cadastros/Unidades": unidades,
  "Cadastros/Usuários": usuarios,
  "Cadastros/Veículos": veiculos,
  "Emissão de CO₂/Painel de emissões": co2,
  "Suporte/Central de ajuda": ajuda,
};
