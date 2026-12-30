import type { VehicleRef } from "./schemas";

/** Dia em Brasília (AAAA-MM-DD), como o core espera. `dia(-1)` é ontem. */
export function dia(delta = 0) {
  const hoje = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
  if (!delta) return hoje;
  const d = new Date(`${hoje}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}
export const n1 = (v: number | null | undefined, casas = 1) =>
  v == null ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: casas });
export const horas = (min: number) =>
  `${Math.floor(min / 60)}h${String(Math.round(min % 60)).padStart(2, "0")}`;
/** Para procurar sem ligar para acento e maiúscula. */
export const simples = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const nomeVeiculo = (v: VehicleRef) =>
  [v.plate, v.description].filter(Boolean).join(" · ") || (v.id ? `Veículo ${v.id}` : "Veículo");
/** Hora do core (Brasília, sem fuso): "14:03", com o dia se não for de hoje. */
export const hora = (iso?: string | null) =>
  !iso
    ? "—"
    : iso.slice(0, 10) === dia()
      ? iso.slice(11, 16)
      : `${iso.slice(8, 10)}/${iso.slice(5, 7)} ${iso.slice(11, 16)}`;
/** Data do core (AAAA-MM-DD) como se lê aqui: 03/05/2027. */
export const data = (iso?: string | null) =>
  iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—";
const TOM: Record<string, string> = {
  good: "var(--st-mov)",
  info: "var(--ck-cyan)",
  warn: "var(--ck-maint)",
  bad: "var(--ck-crit)",
  neutral: "var(--ck-mut)",
  green: "#2f9e44",
  green_light: "#9ad6a0",
  green_dark: "#1e7a38",
  orange: "#f0a868",
  gray: "#cbd2d9",
  yellow: "#e0a526",
  red: "var(--ck-crit)",
};
export const tom = (t: string) => TOM[t] ?? "var(--ck-mut)";
