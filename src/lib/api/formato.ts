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
const TOM: Record<string, string> = {
  good: "var(--ck-green)",
  info: "var(--ck-cyan)",
  warn: "var(--ck-maint)",
  bad: "var(--ck-crit)",
  neutral: "var(--ck-mut)",
  green: "#5a9c3a",
  green_light: "#8cc96a",
  green_dark: "#3c7328",
  orange: "var(--ck-maint)",
  gray: "#9aa7b8",
  yellow: "var(--ck-warn)",
  red: "var(--ck-crit)",
};
export const tom = (t: string) => TOM[t] ?? "var(--ck-mut)";
