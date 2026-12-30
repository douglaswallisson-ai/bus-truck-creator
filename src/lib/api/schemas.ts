import { z } from "zod";

/* Contratos do ss-fleet-core usados pelo app. São os mesmos do front web (ss-fleet-dash), só com os
 * campos que o app mostra. Sem dado chega como null: a tela mostra "—", nunca zero.
 * Horários vêm em Brasília, sem fuso ("2026-10-08T14:03:11"). */
const num = z.number().nullish();
const txt = z.string().nullish();

export const tokenSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
});
export const meSchema = z.object({ id: z.number(), name: txt, login: txt });
export const okSchema = z.unknown();

export const groupsSchema = z.array(
  z.object({ id: z.number(), name: z.string(), corporate_name: txt, logo_url: txt }),
);
export type Group = z.infer<typeof groupsSchema>[number];

export const vehicleRef = z.object({ id: num, plate: txt, description: txt });
export type VehicleRef = z.infer<typeof vehicleRef>;

export const positionsSchema = z.object({
  items: z.array(
    z.object({
      unit_id: z.number(),
      placa: txt,
      descricao: txt,
      latitude: z.number(),
      longitude: z.number(),
      speed: num,
      ignition: z.boolean().nullish(),
      address: txt,
      local_time: txt,
      categoria: txt,
      sem_sinal: z.boolean(),
    }),
  ),
  total: z.number(),
});
export type Position = z.infer<typeof positionsSchema>["items"][number];

export const trackingDaySchema = z.object({
  summary: z.object({ distance_km: num, max_speed_kmh: num, stops: num }),
  events: z.array(
    z.object({ id: z.number(), at: z.string(), type: z.string(), label: z.string(), address: txt }),
  ),
  path: z.array(z.tuple([z.number(), z.number()])),
  current: z
    .object({ at: z.string(), speed_kmh: num, state_label: z.string(), address: txt })
    .nullable(),
});

export const fleetSummarySchema = z.object({
  total: z.number(),
  on_route: num,
  stopped: num,
  maintenance: num,
  no_signal: num,
  km_per_liter: z.object({ value: num, measured: num }).nullish(),
});

export const fleetListSchema = z.object({
  items: z.array(
    z.object({
      vehicle: vehicleRef,
      brand: txt,
      model: txt,
      situation: z.object({ code: z.string(), label: z.string(), tone: z.string() }),
      km_per_liter: num,
    }),
  ),
  total: z.number(),
});
export type FleetVehicle = z.infer<typeof fleetListSchema>["items"][number];

const bands = z.object({
  desirable_pct: num,
  items: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      pct: num,
      desirable: z.boolean(),
      tone: z.string(),
    }),
  ),
});
export type Bands = z.infer<typeof bands>;

export const vehiclePerformanceSchema = z.object({
  vehicle: vehicleRef,
  brand: txt,
  model: txt,
  year: num,
  score: z.object({ value: num, rank: num, ranking_total: num }),
  stats: z.object({ km: num, km_per_liter: num, avg_speed_kmh: num }),
  bands,
});

export const fleetScoreSchema = z.object({
  period_days: z.number(),
  overall_score: num,
  gauge_pct: num,
  vehicles_with_score: z.number(),
});
export const fleetBandsSchema = z.object({ period_days: z.number(), bands });

export const rankingSchema = z.object({
  summary: z.object({
    drivers_scored: z.number(),
    total_km: z.number(),
    average_score: num,
    hours_without_driver_pct: num,
  }),
  items: z.array(
    z.object({ driver_id: z.number(), name: txt, rank: num, score: num, green_pct: num }),
  ),
  total: z.number(),
  next_cursor: txt,
  has_more: z.boolean(),
});

/* Ficha do motorista. CPF, e-mail e número da CNH vêm na resposta e são descartados aqui. */
export const driverSchema = z.object({
  name: txt,
  function_name: txt,
  subgroup: z.object({ name: txt }).nullish(),
  subgroup_label: txt,
  matricula: txt,
  phone: txt,
  admission: txt,
  cnh_category: txt,
  cnh_validate: txt,
  cnh_status: txt,
  aso_validate: txt,
  aso_expired: z.boolean().nullish(),
});
export const driverPerformanceSchema = z.object({
  score: z.object({ value: num, rank: num, ranking_total: num }),
  indicators: z.array(
    z.object({ id: z.string(), label: z.string(), value_pct: num, tone: z.string() }),
  ),
  stats: z.object({ km: num, hours: num, km_per_liter: num }),
  events_per_hour: z.object({
    harsh_braking: num,
    harsh_acceleration: num,
    overspeed: num,
    clutch: num,
  }),
  bands,
});

/* Jornada, escala e espelho de ponto: minutos e situação já apurados pelo core. */
const situacao = z.object({ label: z.string(), tone: z.string() });
const justificativa = z.object({ reason_label: z.string(), details: txt }).nullish();
export const jornadasSchema = z.object({
  rules: z.object({ operation_label: z.string(), text: z.string() }),
  method_note: z.string(),
  summary: z.object({
    drivers_with_journey: num,
    with_infraction: num,
    overtime_minutes: num,
    to_review: num,
    trips_without_driver: num,
  }),
  infraction_counts: z.array(z.object({ rule: z.string(), label: z.string(), count: z.number() })),
  items: z.array(
    z.object({
      journey_id: z.string(),
      driver: z.object({ id: num, name: txt }),
      vehicles: z.array(vehicleRef),
      source: txt,
      start: z.string(),
      end: z.string(),
      journey_minutes: num,
      driving_minutes: num,
      overtime_minutes: num,
      night_minutes: num,
      longest_continuous_driving_minutes: num,
      interjourney_minutes: num,
      pauses: z.array(z.object({ start: z.string(), end: z.string(), minutes: z.number() })),
      infractions: z.array(z.object({ rule: z.string(), title: z.string(), detail: z.string() })),
      to_review: z.boolean(),
      status: situacao,
      schedule: z.object({ label: z.string(), planned: txt }).nullish(),
      justification: justificativa,
    }),
  ),
});
export type JornadaItem = z.infer<typeof jornadasSchema>["items"][number];
export const escalaSchema = z.object({
  summary: z.array(z.object({ label: z.string(), count: z.number() })),
  items: z.array(
    z.object({
      driver: z.object({ id: z.number(), name: txt }),
      planned_start: z.string(),
      planned_end: z.string(),
      line: txt,
      actual_start: txt,
      actual_end: txt,
      status: situacao,
      justified: z.boolean(),
    }),
  ),
});
export const espelhoSchema = z.object({
  summary: z.object({
    days_worked: num,
    journey_minutes: num,
    overtime_minutes: num,
    night_minutes: num,
    infractions: num,
    absences: num,
  }),
  days: z.array(
    z.object({
      date: z.string(),
      entry: txt,
      exit: txt,
      journey_minutes: num,
      overtime_minutes: num,
      status: situacao.nullish(),
      justification: justificativa,
    }),
  ),
});

export const eventsSummarySchema = z.object({
  critical: num,
  overspeed: num,
  harsh_braking: num,
  harsh_acceleration: num,
});
export const eventsSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      severity: z.object({ code: z.string(), label: z.string() }),
      occurred_at: z.string(),
      vehicle: vehicleRef,
      driver: z.object({ id: num, name: z.string() }).nullable(),
      address: txt,
      speed_kmh: num,
      seen: z.boolean(),
      notified_at: txt,
    }),
  ),
  total: z.number(),
  driving_delay_note: txt,
});
export type SafetyEvent = z.infer<typeof eventsSchema>["items"][number];
export const notifySchema = z.object({ message: z.string() });

export const suggestionsSchema = z.object({ items: z.array(z.string()) });
export const askSchema = z.object({
  conversation: z.object({ id: z.string() }),
  answer: z.object({ text: z.string(), gaps: z.array(z.string()).default([]) }),
});

const menuItem = z.object({ slug: z.string() });
export const menuSchema = z.object({
  categories: z.array(z.object({ tools: z.array(menuItem) })),
  top_level: z.array(menuItem),
  global_tools: z.array(menuItem),
});

export const planoMesesSchema = z.object({
  meses: z.array(z.object({ inicio: z.string(), fim: z.string(), dias_com_dado: z.number() })),
});
export const planoSchema = z.object({
  periodo: z.object({ inicio: z.string(), fim: z.string() }),
  acoes_ordenadas: z.array(
    z.object({
      posicao: z.number(),
      chave: z.string(),
      severidade: txt,
      porque: txt,
      recomendacao: txt,
      efeito_esperado: txt,
      prazo_dias: num,
      dono_sugerido: txt,
    }),
  ),
  insight: z
    .object({ texto: z.string(), blocos: z.object({ narrativa: z.string() }).nullish() })
    .nullish(),
});

export const catalogoSchema = z.object({
  groups: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      items: z.array(
        z.object({ slug: z.string(), name: z.string(), description: z.string(), kind: z.string() }),
      ),
    }),
  ),
});
/** A plataforma descreve cada relatório: os filtros que aceita e as colunas que devolve. */
export const relatorioSchema = z.object({
  slug: z.string(),
  name: z.string(),
  description: z.string(),
  group_label: z.string(),
  filters: z.array(
    z.object({
      key: z.string(),
      type: z.string(),
      label: z.string(),
      required: z.boolean(),
      max_days: z.number().nullish(),
      default_days: z.number().nullish(),
      fleet_max_days: z.number().nullish(),
      options: z.array(z.object({ value: z.string(), label: z.string() })).nullish(),
      min: z.number().nullish(),
      max: z.number().nullish(),
      default: z.number().nullish(),
      unit: z.string().nullish(),
    }),
  ),
  columns: z.array(
    z.object({
      key: z.string(),
      header: z.string(),
      type: z.string(),
      unit: z.string().nullish(),
      digits: z.number().nullish(),
    }),
  ),
  export_formats: z.array(z.string()),
  note: z.string().nullish(),
});
export const linhasRelatorioSchema = z.object({
  items: z.array(z.record(z.unknown())),
  next_cursor: z.string().nullish(),
  total: z.number().nullish(),
  empty_reason: z.string().nullish(),
  periodo_ajustado: z.object({ start: z.string(), end: z.string() }).nullish(),
  // Cada relatório tem o seu resumo; o app só usa estes campos.
  summary: z
    .object({
      ate: z.string().nullish(),
      km_sem_motorista: z.number().nullish(),
      pct_sem_motorista: z.number().nullish(),
    })
    .nullish()
    .catch(null),
});
export const escolhasSchema = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      name: z.string().nullish(),
      label: z.string().nullish(),
      label2: z.string().nullish(),
      matricula: z.string().nullish(),
    }),
  ),
});
