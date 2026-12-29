import { createFileRoute } from "@tanstack/react-router";

/* Repassa as chamadas do app ao ss-fleet-core, sem mudar nada nele.
 * O core só aceita navegador de endereços cadastrados (CORS); de servidor para servidor isso não se
 * aplica, e é assim que o front web do time também conecta (regra de proxy do Amplify).
 *
 * SS_API_URL (só no servidor, nunca VITE_) = endereço da API, sem barra no fim.
 * Só passa o que está nesta lista: o app não vira porta de entrada para o resto do core. */
const GET = [
  /^auth\/me$/,
  /^groups$/,
  /^groups\/\d+\/logo$/,
  /^positions$/,
  /^tracking\/day$/,
  /^fleet-vehicles$/,
  /^fleet-vehicles\/summary$/,
  /^fleet-vehicles\/\d+\/performance$/,
  /^fleet-performance\/(summary|bands)$/,
  /^driver-performance$/,
  /^safety-events$/,
  /^safety-events\/summary$/,
  /^assistant\/suggestions$/,
  /^me\/tools$/,
  /^ai-fleet\/(meses|painel)$/,
  // ferramentas do "Mais": só leitura (src/lib/api/ferramentas.ts)
  /^(drivers|driver-journeys|driver-rewards|driver-score-config|users|subgroups|vehicles)$/,
  /^(fleet-benchmark|devices|tires|alarms|pois|fences|passengers|cost-centers)$/,
  /^(bus-lines|bus-line-groups|bus-line-shifts)$/,
  /^bus-trips(\/overview)?$/,
  /^fleet-hardware(\/summary)?$/,
  /^video-alerts(\/summary)?$/,
  /^fuel\/(overview|stations)$/,
  /^fines\/(board|summary)$/,
  /^synoptic\/(urban|charter)$/,
  /^maintenance\/(summary|preventive|alerts)$/,
  /^maintenance\/(diagnostics|dpf)\/(summary|vehicles)$/,
  /^management\/overview$/,
  /^operational-panel\/today$/,
  /^emissions\/co2$/,
  /^support\/faq$/,
  /^reports\/catalog$/,
  /^reports\/[a-z0-9-]+\/(definition|rows|export)$/,
];
const POST = [
  /^auth\/(login|refresh|logout|forgot-password)$/,
  /^safety-events\/[ad]\d+\/(seen|notify-driver)$/,
  /^assistant\/messages$/,
];
/* No core, as listas terminam com barra; sem ela, ele responde com um redirecionamento. */
const LISTAS = new Set([
  "groups",
  "positions",
  "fleet-vehicles",
  "driver-performance",
  "safety-events",
  "drivers",
  "driver-journeys",
  "driver-rewards",
  "driver-score-config",
  "users",
  "subgroups",
  "vehicles",
  "fleet-benchmark",
  "fleet-hardware",
  "devices",
  "tires",
  "alarms",
  "pois",
  "fences",
  "passengers",
  "cost-centers",
  "bus-lines",
  "bus-line-groups",
  "bus-line-shifts",
  "bus-trips",
  "video-alerts",
]);
/* Consultas que o core demora a montar: a Selma leva minutos; o plano soma o mês inteiro. */
const PRAZO: Record<string, number> = { "assistant/messages": 300_000, "ai-fleet/painel": 120_000 };
const MAX_CORPO = 16_384;

const erro = (status: number, detail: string) =>
  Response.json({ detail }, { status, headers: { "cache-control": "no-store" } });

async function repassar(request: Request, permitidos: RegExp[]): Promise<Response> {
  const url = new URL(request.url);
  const caminho = url.pathname.replace(/^\/api\/v1\//, "").replace(/\/$/, "");
  if (!permitidos.some((r) => r.test(caminho))) return erro(404, "Consulta não disponível no app.");

  const base = process.env["SS_API_URL"]?.replace(/\/+$/, "");
  if (!base) return erro(503, "O app ainda não foi ligado à plataforma (falta SS_API_URL).");

  const headers = new Headers({ accept: request.headers.get("accept") ?? "application/json" });
  const token = request.headers.get("authorization");
  if (token) headers.set("authorization", token);
  const agente = request.headers.get("user-agent");
  if (agente) headers.set("user-agent", agente);
  // Para o limite de tentativas de login do core contar por pessoa.
  const ip = request.headers.get("cf-connecting-ip");
  if (ip) headers.set("x-forwarded-for", ip);

  let body: string | null = null;
  if (request.method === "POST") {
    body = await request.text();
    if (body.length > MAX_CORPO) return erro(413, "Mensagem grande demais.");
    if (body) headers.set("content-type", "application/json");
  }

  let r: Response;
  try {
    r = await fetch(`${base}/api/v1/${caminho}${LISTAS.has(caminho) ? "/" : ""}${url.search}`, {
      method: request.method,
      headers,
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(
        PRAZO[caminho] ??
          (/^reports\/.*\/export$/.test(caminho)
            ? 300_000
            : caminho.startsWith("reports/")
              ? 120_000
              : 60_000),
      ),
    });
  } catch {
    return erro(504, "A plataforma não respondeu. Tente de novo.");
  }
  if (r.status >= 300 && r.status < 400) return erro(502, "Resposta inesperada da plataforma.");

  const saida = new Headers({
    "content-type": r.headers.get("content-type") ?? "application/json",
    "x-content-type-options": "nosniff",
    "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    "cache-control": caminho.endsWith("/logo") ? "public, max-age=3600" : "no-store",
  });
  for (const h of ["x-request-id", "retry-after"]) {
    const v = r.headers.get(h);
    if (v) saida.set(h, v);
  }
  return new Response(r.body, { status: r.status, headers: saida });
}

export const Route = createFileRoute("/api/v1/$")({
  server: {
    handlers: {
      GET: ({ request }) => repassar(request, GET),
      POST: ({ request }) => repassar(request, POST),
    },
  },
});
