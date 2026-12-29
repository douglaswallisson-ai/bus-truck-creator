import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  Bus,
  CalendarClock,
  Check,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  FolderCog,
  Fuel,
  Gauge,
  Grip,
  LayoutGrid,
  Leaf,
  LifeBuoy,
  LogOut,
  Mail,
  Map as MapIcon,
  MessageSquare,
  Search,
  ShieldCheck,
  Signal,
  Sparkles,
  TriangleAlert,
  Truck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import selma from "@/assets/selma-portrait.png";
import { getUser, loadJSON, logout, todayKey } from "@/lib/auth";
import { SelmaChat } from "@/components/selma-chat";
import { FERRAMENTAS } from "@/components/tools-data";
import { Beta, BETA_TOOLS } from "@/components/beta";
import { LiveMap } from "@/components/live-map";
import { POSICOES } from "@/lib/posicoes";
import { CLIENTS, clientById, monogram, total, type Client } from "@/lib/clients";

/* ------------------------------------------------------------------ */
/* Dados demonstrativos (sem conexão com a operação real)              */
/* ------------------------------------------------------------------ */
type St = "mov" | "stop" | "off" | "maint";
type Filter = "all" | St;
type Vehicle = {
  id: string;
  plate: string;
  model: string;
  driver: string;
  st: St;
  spd: number;
  rpm: number;
  fuel: number;
  temp: number;
  kml: number;
  score: number;
  green: number;
  yellow: number;
  red: number;
  km: number;
  loc: string;
  upd: string;
  bus: boolean;
  at: [number, number];
  trail?: [number, number][];
};
type Alert = {
  id: number;
  sev: "crit" | "warn" | "info";
  icon: typeof Bell;
  v: string;
  t: string;
  d: string;
  w: string;
};

const ST: Record<St, { l: string; c: string }> = {
  mov: { l: "Em movimento", c: "var(--ck-green)" },
  stop: { l: "Parado", c: "var(--ck-cyan)" },
  off: { l: "Offline", c: "var(--ck-mut)" },
  maint: { l: "Manutenção", c: "var(--ck-maint)" },
};
const baseVehicles: Omit<Vehicle, "at" | "loc" | "trail">[] = [
  {
    id: "SS-1024",
    plate: "RTH4B28",
    model: "Mercedes-Benz Actros",
    driver: "Carlos Oliveira",
    st: "mov",
    spd: 72,
    rpm: 1350,
    fuel: 64,
    temp: 88,
    kml: 2.9,
    score: 96,
    green: 81,
    yellow: 15,
    red: 4,
    km: 286,
    upd: "há 30 s",
    bus: false,
  },
  {
    id: "SS-1038",
    plate: "FJK7D19",
    model: "Marcopolo Paradiso",
    driver: "João Silva",
    st: "mov",
    spd: 64,
    rpm: 1580,
    fuel: 41,
    temp: 91,
    kml: 2.6,
    score: 78,
    green: 58,
    yellow: 27,
    red: 15,
    km: 212,
    upd: "há 30 s",
    bus: true,
  },
  {
    id: "SS-1042",
    plate: "GHL2A56",
    model: "Volvo FH 460",
    driver: "Mariana Santos",
    st: "stop",
    spd: 0,
    rpm: 650,
    fuel: 52,
    temp: 84,
    kml: 2.8,
    score: 94,
    green: 79,
    yellow: 17,
    red: 4,
    km: 94,
    upd: "há 1 min",
    bus: false,
  },
  {
    id: "SS-1056",
    plate: "BXC9E32",
    model: "Mercedes-Benz OF 1721",
    driver: "Pedro Costa",
    st: "mov",
    spd: 48,
    rpm: 1420,
    fuel: 73,
    temp: 87,
    kml: 3.4,
    score: 89,
    green: 72,
    yellow: 20,
    red: 8,
    km: 131,
    upd: "há 30 s",
    bus: true,
  },
  {
    id: "SS-1061",
    plate: "QWE3C87",
    model: "Scania R 450",
    driver: "Rafael Lima",
    st: "maint",
    spd: 0,
    rpm: 0,
    fuel: 35,
    temp: 0,
    kml: 3.0,
    score: 85,
    green: 70,
    yellow: 22,
    red: 8,
    km: 0,
    upd: "há 3 h",
    bus: false,
  },
  {
    id: "SS-1080",
    plate: "LTR8H02",
    model: "Volvo B450R",
    driver: "Marcos Teixeira",
    st: "off",
    spd: 0,
    rpm: 0,
    fuel: 47,
    temp: 0,
    kml: 2.7,
    score: 82,
    green: 66,
    yellow: 24,
    red: 10,
    km: 157,
    upd: "há 2 h",
    bus: true,
  },
];
const tasks = [
  {
    title: "Treinar motorista",
    desc: "Acelerações e frenagens bruscas acima da média da frota.",
    metric: "Eventos de risco",
    from: "18",
    to: "8/sem",
    tag: "Alta prioridade",
  },
  {
    title: "Melhorar a faixa verde de condução",
    desc: "Aumentar o tempo de operação na faixa econômica do motor.",
    metric: "Tempo na faixa verde",
    from: "62%",
    to: "75%",
    tag: "Eficiência",
  },
  {
    title: "Melhorar consumo km/L",
    desc: "Revisar o tempo ocioso e orientar a condução econômica.",
    metric: "Consumo médio",
    from: "3,2",
    to: "3,6",
    tag: "Economia",
  },
];
const baseAlerts: Alert[] = [
  {
    id: 1,
    sev: "crit",
    icon: TriangleAlert,
    v: "SS-1038",
    t: "Excesso de velocidade",
    d: "97 km/h em trecho de 80 km/h. Local: {loc}.",
    w: "há 4 min",
  },
  {
    id: 2,
    sev: "crit",
    icon: Activity,
    v: "SS-1038",
    t: "3 frenagens bruscas em 10 min",
    d: "Ônibus com passageiros. Local: {loc}.",
    w: "há 9 min",
  },
  {
    id: 3,
    sev: "warn",
    icon: Fuel,
    v: "SS-1042",
    t: "Motor ligado parado há 38 min",
    d: "Local: {loc}. Cerca de 1,4 L de diesel.",
    w: "há 12 min",
  },
  {
    id: 4,
    sev: "warn",
    icon: Signal,
    v: "SS-1080",
    t: "Sem sinal há 2 horas",
    d: "Última posição: {loc}.",
    w: "há 2 h",
  },
  {
    id: 5,
    sev: "info",
    icon: Wrench,
    v: "SS-1061",
    t: "Em manutenção",
    d: "Previsão de liberação hoje às 16h. Local: {loc}.",
    w: "há 3 h",
  },
];

const nav = [
  { name: "Visão geral", short: "Início", path: "/", icon: LayoutGrid },
  { name: "Mapa ao vivo", short: "Mapa", path: "/mapa", icon: MapIcon },
  { name: "Plano de ação", short: "Selma", path: "/plano", icon: null },
  { name: "Minha frota", short: "Frota", path: "/frota", icon: Truck },
  { name: "Condução", short: "Condução", path: "/conducao", icon: Gauge },
] as const;

/* Barra inferior do celular: Condução sai para dar lugar ao "Mais"
 * (ela continua no menu lateral e como quadradinho dentro do Mais). */
const tabs = [
  nav[0],
  nav[1],
  nav[2],
  nav[3],
  { name: "Mais", short: "Mais", path: "/mais", icon: Grip },
] as const;

/* Todos os módulos da plataforma SS (hub "Ferramentas") */
const toolGroups = [
  {
    icon: Users,
    name: "Pessoas",
    items: ["Motoristas", "Jornada, escala e ponto", "Premiação", "Metas e pesos da premiação"],
  },
  {
    icon: Truck,
    name: "Frota",
    items: [
      "Veículos",
      "Tracking",
      "Desempenho",
      "Benchmark com o mercado",
      "Hardware",
      "Combustível",
      "Escala de viagem",
      "Roteirização",
      "Checklist",
      "Multas",
    ],
  },
  {
    icon: Bus,
    name: "Urbano",
    items: [
      "Painel sinótico",
      "Gestão de viagens",
      "Padrão por linha",
      "Contagem de passageiros",
      "Grupos de linhas",
    ],
  },
  {
    icon: CalendarClock,
    name: "Fretamento",
    items: [
      "Viagens",
      "Layout de assentos",
      "Contagem de passageiros",
      "Cadastro de passageiros",
      "Centros de custo",
      "Turnos",
    ],
  },
  { icon: ShieldCheck, name: "Segurança", items: ["Eventos", "Videotelemetria"] },
  {
    icon: Wrench,
    name: "Manutenção",
    items: [
      "Painel de manutenção",
      "Sinais do motor",
      "Pneus",
      "Diagnóstico (DTC)",
      "Regeneração (DPF)",
    ],
  },
  { icon: Gauge, name: "Gerencial", items: ["Indicadores", "Visão operacional"] },
  { icon: Sparkles, name: "IA Ops Advisor", items: ["Diagnóstico estratégico", "Plano de ação"] },
  {
    icon: FolderCog,
    name: "Cadastros",
    items: [
      "Alarme",
      "Combustível",
      "Dispositivos",
      "Equipamentos por veículo",
      "Garagens",
      "Grupos",
      "Linhas",
      "Pontos de parada",
      "Pontos e cercas",
      "Cercas com alerta",
      "Unidades",
      "Usuários",
      "Veículos",
    ],
  },
  {
    icon: FileText,
    name: "Relatórios",
    items: ["Operacionais", "Telemetria", "Central de relatórios"],
  },
  { icon: Leaf, name: "Emissão de CO₂", items: ["Painel de emissões"] },
  { icon: LifeBuoy, name: "Suporte", items: ["Selma", "Central de ajuda"] },
];

/* Estado compartilhado entre as rotas (cada rota monta o componente de novo) */
const shared: Record<string, unknown> = {};
/** Chamar ao trocar de cliente ou sair: filtro, seleção e alertas são do cliente anterior. */
export function resetShared() {
  for (const k of Object.keys(shared)) delete shared[k];
}

/* Amostra de cada cliente: códigos, placas e motoristas próprios. */
const NOMES = [
  "Lucas",
  "Fernanda",
  "André",
  "Patrícia",
  "Bruno",
  "Helena",
  "Diego",
  "Sônia",
  "Renato",
  "Camila",
  "Otávio",
];
const SOBRENOMES = ["Moreira", "Pacheco", "Nunes", "Farias", "Barros", "Queiroz", "Siqueira"];
function dataFor(c: Client) {
  const s = c.shift;
  const code = (id: string) => `SS-${Number(id.slice(3)) + s * 100}`;
  const vehicles: Vehicle[] = baseVehicles.map((b, i) => {
    const v = { ...b, ...POSICOES[c.id]![i]! };
    return s === 0
      ? v
      : {
          ...v,
          id: code(v.id),
          plate: `${String.fromCharCode(65 + s * 3)}${v.plate.slice(1, 3)}${v.plate.slice(3, 6)}${(Number(v.plate[6]) + s) % 10}`,
          driver: `${NOMES[(s * 2 + i) % NOMES.length]} ${SOBRENOMES[(s + i) % SOBRENOMES.length]}`,
          score: Math.max(60, Math.min(98, v.score + c.score - 92)),
        };
  });
  // sem crítico no cliente, a amostra também não mostra nenhum
  const alerts = baseAlerts
    .filter((a) => a.sev !== "crit" || a.id <= c.crit)
    .map((a) => ({
      ...a,
      v: code(a.v),
      d: a.d.replace("{loc}", vehicles.find((v) => v.id === code(a.v))?.loc ?? ""),
    }));
  const COUNT: Partial<Record<Filter, number>> = {
    all: total(c),
    mov: c.mov,
    stop: c.stop,
    off: c.off,
  };
  return { vehicles, alerts, COUNT, hotId: code("SS-1038") };
}

/* Condução por período. A plataforma calcula sempre até ontem. */
type Dias = 7 | 30 | 90;
const PERIODO: Record<
  Dias,
  { d: number; g: number; y: number; fr: number; oc: string; vel: number; ac: number }
> = {
  7: { d: 0, g: 62, y: 27, fr: 24, oc: "8,2", vel: 7, ac: 31 },
  30: { d: -2, g: 60, y: 28, fr: 109, oc: "8,6", vel: 26, ac: 142 },
  90: { d: -4, g: 57, y: 30, fr: 351, oc: "9,1", vel: 88, ac: 447 },
};
const saudacao = () => {
  const h = new Date().getHours();
  return h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
};
function useShared<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const [val, setVal] = useState<T>(() => (key in shared ? (shared[key] as T) : initial));
  const set = (v: T | ((p: T) => T)) =>
    setVal((prev) => {
      const next = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
      shared[key] = next;
      return next;
    });
  return [val, set];
}

const fmt = (n: number) => String(n).replace(".", ",");
const scoreClass = (s: number) => (s >= 88 ? "ck-good" : s >= 80 ? "ck-mid" : "ck-bad");
const initials = (n: string) =>
  n
    .split(" ")
    .map((w) => w[0])
    .join("");
const platefmt = (p: string) => `${p.slice(0, 3)}-${p.slice(3)}`;
function semi(cx: number, cy: number, r: number, f: number) {
  const a = Math.PI * (1 - f);
  return `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
}

/* ------------------------------------------------------------------ */
export function Telemetry({ view = "Visão geral" }: { view?: string }) {
  const navigate = useNavigate();
  const mode = "light"; // o app usa somente o tema claro
  const user = typeof window !== "undefined" ? getUser() : null;
  const client = clientById(user?.client) ?? CLIENTS[0]!;
  const { vehicles, alerts, COUNT, hotId } = useMemo(() => dataFor(client), [client]);
  const byId = (id: string) => vehicles.find((v) => v.id === id) ?? vehicles[1]!;
  const [dias, setDias] = useShared<Dias>("dias", 7);
  const [avisados, setAvisados] = useShared<number[]>("avisados", []);
  const [done, setDone] = useShared<number[]>("done", []);
  const [treated, setTreated] = useShared<number[]>("treated", []);
  const [filter, setFilter] = useShared<Filter>("filter", "all");
  const [sel, setSel] = useShared<string>("sel", hotId);
  const [query, setQuery] = useState("");
  const [focusMap] = useState(() => shared["focusMap"] === true);
  useEffect(() => {
    delete shared["focusMap"];
  }, []);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toolGroup, setToolGroup] = useState<string | null>(null);
  const [toolSel, setToolSel] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const userName = user?.name ?? "Gestor";
  const sair = () => {
    logout();
    resetShared();
    navigate({ to: "/login" });
  };

  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light";
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const openAlerts = alerts.filter((a) => !treated.includes(a.id));
  const hot = client.crit > 0 && !treated.includes(1);
  const pending = tasks.length - done.length;
  const copy = (t: string) =>
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(
      () => setToast(`Telefone copiado: ${t}`),
      () => setToast(`Telefone: ${t}`),
    );
  const goFleet = (f: Filter) => {
    setFilter(f);
    navigate({ to: "/frota" });
  };
  const showOnMap = (id: string) => {
    shared["focusMap"] = true;
    setSel(id);
    setFilter("all");
    setVehicleId(null);
    navigate({ to: "/mapa" });
  };

  const ClientBtn = user?.ss ? (
    <button
      className="ck-client"
      onClick={() => navigate({ to: "/clientes" })}
      aria-label={`Cliente ${client.name}. Trocar cliente`}
    >
      <span className="cl-mono">{monogram(client.name)}</span>
      <span>
        <strong>{client.name}</strong>
        <small>Trocar cliente</small>
      </span>
      <ChevronsUpDown size={15} style={{ flex: "none", color: "var(--ck-mut)" }} />
    </button>
  ) : null;
  const ThemeBtn = null;
  const BellBtn = (
    <button className="ck-hb" onClick={() => setAlertsOpen(true)} aria-label="Alertas">
      <Bell size={19} />
      {openAlerts.length > 0 && <span className="ck-dot" />}
    </button>
  );

  const vRow = (v: Vehicle) => {
    const isHot = v.id === hotId && hot;
    return (
      <button className="ck-v" key={v.id} onClick={() => setVehicleId(v.id)}>
        <span className="ck-st" style={{ background: isHot ? "var(--ck-crit)" : ST[v.st].c }} />
        <span className="ck-vi">{v.bus ? <Bus size={20} /> : <Truck size={20} />}</span>
        <span className="ck-vt">
          <strong>
            {v.id} · {v.model.split(" ").slice(-1)[0]}
          </strong>
          <small>
            {v.driver} · {v.loc}
          </small>
        </span>
        <span className="ck-vs">
          <b className="ck-num" style={isHot ? { color: "var(--ck-critfg)" } : undefined}>
            {v.spd}
          </b>
          <small>{v.st === "mov" ? "km/h" : ST[v.st].l.toLowerCase()}</small>
        </span>
      </button>
    );
  };
  const chips = (
    <div className="ck-chips">
      {(
        [
          ["all", "Todos"],
          ["mov", "Movimento"],
          ["stop", "Parados"],
          ["off", "Offline"],
          ["maint", "Manutenção"],
        ] as [Filter, string][]
      ).map(([k, l]) => (
        <button
          key={k}
          className="ck-chip"
          aria-pressed={filter === k}
          onClick={() => setFilter(k)}
        >
          {k !== "all" && <i className="ck-d" style={{ background: ST[k].c }} />}
          {l}
          {COUNT[k] !== undefined && <span className="ck-num">{COUNT[k]}</span>}
        </button>
      ))}
    </div>
  );
  const searchBox = (placeholder: string) => (
    <label className="ck-search">
      <Search size={17} />
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          const q = e.target.value.toLowerCase();
          const hit =
            q && vehicles.find((v) => `${v.id} ${v.plate} ${v.driver}`.toLowerCase().includes(q));
          if (hit) setSel(hit.id);
        }}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  );
  const matches = (v: Vehicle) =>
    (filter === "all" || v.st === filter) &&
    `${v.id} ${v.plate} ${v.driver} ${v.model}`.toLowerCase().includes(query.toLowerCase());

  /* ---------------- telas ---------------- */
  const cons = [3.0, 3.1, 3.05, 3.2, 3.15, 3.3, 3.2];
  const pts = cons.map(
    (c, i) => `${((i / 6) * 150).toFixed(1)},${(34 - ((c - 2.9) / 0.8) * 30).toFixed(1)}`,
  );
  const home = (
    <div className="ck-cols">
      <div className="ck-col">
        <div className="ck-greet">
          <span>
            {saudacao()}, <b>{userName.split(" ")[0]}</b> · {client.name}
          </span>
          <span className="ck-live">
            <i />
            ao vivo
          </span>
        </div>
        <div className="ck-gauge">
          <svg viewBox="0 0 300 165" aria-hidden="true">
            <defs>
              <linearGradient id="ck-g" x1="0" x2="1">
                <stop offset="0" stopColor="#7FBF50" />
                <stop offset="1" stopColor="#32A9D9" />
              </linearGradient>
            </defs>
            <path
              d={semi(150, 150, 112, 1)}
              fill="none"
              stroke="var(--ck-card2)"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d={semi(150, 150, 112, (client.mov + client.stop) / total(client))}
              fill="none"
              stroke="url(#ck-g)"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <g stroke="var(--ck-tick)" strokeWidth="2">
              {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                const a = Math.PI * (1 - f);
                return (
                  <line
                    key={f}
                    x1={150 + 128 * Math.cos(a)}
                    y1={150 - 128 * Math.sin(a)}
                    x2={150 + 136 * Math.cos(a)}
                    y2={150 - 136 * Math.sin(a)}
                  />
                );
              })}
            </g>
          </svg>
          <div className="ck-gc">
            <b className="ck-num">{client.mov + client.stop}</b>
            <small>de {total(client)} veículos em operação</small>
          </div>
        </div>
        <div className="ck-tiles">
          {(["mov", "stop", "off"] as St[]).map((k) => (
            <button key={k} className="ck-tile" onClick={() => goFleet(k)}>
              <small>
                <i className="ck-d" style={{ background: ST[k].c }} />
                {k === "mov" ? "Movimento" : k === "stop" ? "Parados" : "Offline"}
              </small>
              <b className="ck-num">{COUNT[k]}</b>
            </button>
          ))}
        </div>
        {hot && (
          <button className="ck-crit" onClick={() => setAlertsOpen(true)}>
            <span className="ck-crit-ic">
              <TriangleAlert size={18} />
            </span>
            <span>
              <strong>Excesso de velocidade</strong>
              <small>
                {hotId} · {byId(hotId).driver} · {byId(hotId).loc}
              </small>
            </span>
            <span className="ck-crit-sp ck-num">
              97<small> km/h</small>
            </span>
          </button>
        )}
      </div>
      <div className="ck-col">
        <div className="ck-sec">
          <span>INDICADORES · 7 DIAS</span>
          <Link to="/conducao">Condução</Link>
        </div>
        <div className="ck-card ck-kp">
          <div>
            <small>Consumo médio</small>
            <b className="ck-num">
              3,2<em>km/L</em>
            </b>
            <svg
              className="ck-spark"
              viewBox="0 0 150 36"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon points={`0,36 ${pts.join(" ")} 150,36`} fill="#32A9D9" opacity=".16" />
              <polyline
                points={pts.join(" ")}
                fill="none"
                stroke="var(--ck-cyan)"
                strokeWidth="2"
              />
            </svg>
            <span className="ck-up">▲ 8,4% vs anterior</span>
          </div>
          <div>
            <small>Condução segura</small>
            <b className="ck-num">
              {client.score}
              <em>/100</em>
            </b>
            <div className="ck-bar" style={{ marginTop: 14 }}>
              <span style={{ width: `${client.score}%` }} />
            </div>
            <span className="ck-up ck-block">▲ 5 pontos</span>
          </div>
          <div>
            <small>Faixa verde</small>
            <b className="ck-num">
              62<em>%</em>
            </b>
            <div className="ck-bar">
              <span style={{ width: "62%" }} />
              <i style={{ left: "75%" }} />
            </div>
            <span className="ck-wn ck-block">Meta 75%</span>
          </div>
          <div>
            <small>Distância</small>
            <b className="ck-num">
              18.456<em>km</em>
            </b>
            <span className="ck-up ck-block">▲ 12,6%</span>
          </div>
        </div>
        <Link to="/plano" className="ck-card ck-selma">
          <img src={selma} alt="" />
          <span>
            <strong>SELMA · AI OPS ADVISER</strong>
            <p>
              Achei <b>3 oportunidades</b> para economizar até <b>12% de diesel</b> nesta semana.
            </p>
          </span>
          <ChevronRight size={18} />
        </Link>
      </div>
      <div className="ck-col ck-span">
        <div className="ck-sec">
          <span>EM OPERAÇÃO</span>
          <Link to="/frota">Ver frota</Link>
        </div>
        <div className="ck-vlist">{vehicles.slice(0, 3).map(vRow)}</div>
      </div>
    </div>
  );

  const selected = byId(sel);
  const map = (
    <div className="ck-mapbox">
      <LiveMap
        pins={vehicles.filter(matches).map((v) => ({
          id: v.id,
          at: v.at,
          ...(v.trail ? { trail: v.trail } : {}),
          color: v.id === hotId && hot ? "var(--ck-crit)" : ST[v.st].c,
          text:
            v.st === "mov" ? String(v.spd) : v.st === "stop" ? "P" : v.st === "maint" ? "M" : "–",
          label: `${v.id}, ${ST[v.st].l}, ${v.loc}`,
        }))}
        sel={sel}
        focus={focusMap}
        onSelect={setSel}
      />
      <div className="ck-maptop">
        {searchBox("Buscar placa, veículo ou motorista")}
        {chips}
      </div>
      {selected && (
        <section className="ck-sheet" aria-label="Veículo selecionado">
          <div className="ck-grab" />
          <div className="ck-sheet-h">
            <span className="ck-vi">{selected.bus ? <Bus size={20} /> : <Truck size={20} />}</span>
            <div>
              <strong>
                {selected.id}
                <span className="ck-pill">
                  <i className="ck-d" style={{ background: ST[selected.st].c }} />
                  {ST[selected.st].l}
                </span>
              </strong>
              <small>
                {selected.driver} · {selected.loc}
              </small>
            </div>
          </div>
          <div className="ck-minis">
            <div>
              <b className="ck-num">{selected.spd}</b>
              <small>km/h</small>
            </div>
            <div>
              <b className="ck-num">{selected.fuel}%</b>
              <small>
                diesel
                <Beta />
              </small>
            </div>
            <div>
              <b className="ck-num">{fmt(selected.kml)}</b>
              <small>km/L</small>
            </div>
            <div>
              <b className={`ck-num ${scoreClass(selected.score)}`}>{selected.score}</b>
              <small>nota</small>
            </div>
          </div>
          <div className="ck-two">
            <button
              className="ck-btn ghost"
              onClick={() => setToast(`Mensagem enviada a ${selected.driver} (exemplo)`)}
            >
              <MessageSquare size={16} /> Mensagem <Beta />
            </button>
            <button className="ck-btn" onClick={() => setVehicleId(selected.id)}>
              Abrir veículo <ChevronRight size={16} />
            </button>
          </div>
        </section>
      )}
    </div>
  );

  const fleetList = vehicles.filter(matches);
  const fleet = (
    <div className="ck-stack">
      {searchBox("Placa, veículo ou motorista")}
      {chips}
      <div className="ck-vlist">
        {fleetList.length ? (
          fleetList.map(vRow)
        ) : (
          <p className="ck-empty">Nenhum veículo com esse filtro nesta amostra.</p>
        )}
      </div>
    </div>
  );

  const ranking = [...vehicles].sort((a, b) => b.score - a.score);
  const per = PERIODO[dias];
  const nota = client.score + per.d;
  const driving = (
    <div className="ck-cols">
      <div className="ck-col">
        <div className="ck-chips" role="group" aria-label="Período">
          {([7, 30, 90] as Dias[]).map((d) => (
            <button
              key={d}
              className="ck-chip"
              aria-pressed={dias === d}
              onClick={() => setDias(d)}
            >
              {d} dias
            </button>
          ))}
        </div>
        <div className="ck-gauge">
          <svg viewBox="0 0 300 165" aria-hidden="true">
            <path
              d={semi(150, 150, 112, 1)}
              fill="none"
              stroke="var(--ck-card2)"
              strokeWidth="16"
              strokeLinecap="round"
            />
            <path
              d={semi(150, 150, 112, nota / 100)}
              fill="none"
              stroke="var(--ck-green)"
              strokeWidth="16"
              strokeLinecap="round"
            />
          </svg>
          <div className="ck-gc">
            <b className="ck-num">{nota}</b>
            <small>nota da frota · até ontem</small>
          </div>
        </div>
        <div className="ck-card ck-pad">
          <div className="ck-row">
            <span>Faixas de condução</span>
            <span className="ck-wn">meta 75% na verde</span>
          </div>
          <div className="ck-bands">
            <span style={{ flex: per.g, background: "var(--ck-green)" }} />
            <span style={{ flex: per.y, background: "var(--ck-warn)" }} />
            <span style={{ flex: 100 - per.g - per.y, background: "var(--ck-crit)" }} />
          </div>
          <div className="ck-bands-l">
            <span>
              <b>{per.g}%</b> verde
            </span>
            <span>
              <b>{per.y}%</b> amarela
            </span>
            <span>
              <b>{100 - per.g - per.y}%</b> vermelha
            </span>
          </div>
        </div>
        <div className="ck-card ck-kp">
          <div>
            <small>Frenagens bruscas</small>
            <b className="ck-num">
              {per.fr}
              <em>eventos</em>
            </b>
            <span className="ck-up ck-block">▼ 18% no período</span>
          </div>
          <div>
            <small>Tempo ocioso</small>
            <b className="ck-num">
              {per.oc}
              <em>%</em>
            </b>
            <span className="ck-up ck-block">▼ 3% no período</span>
          </div>
          <div>
            <small>Excessos de velocidade</small>
            <b className="ck-num">
              {per.vel}
              <em>eventos</em>
            </b>
            <span className="ck-dn ck-block">▲ 2 no período</span>
          </div>
          <div>
            <small>Acelerações bruscas</small>
            <b className="ck-num">
              {per.ac}
              <em>eventos</em>
            </b>
            <span className="ck-up ck-block">▼ 9%</span>
          </div>
        </div>
      </div>
      <div className="ck-col">
        <div className="ck-sec">
          <span>MOTORISTAS</span>
          <span>nota /100</span>
        </div>
        <div className="ck-card">
          {ranking.map((v, i) => (
            <button key={v.id} className="ck-rank" onClick={() => setVehicleId(v.id)}>
              <span className="ck-pos ck-num">{i + 1}</span>
              <span className="ck-av">{initials(v.driver)}</span>
              <span>
                <strong>{v.driver}</strong>
                <small>
                  {v.id} · {v.green}% na faixa verde
                </small>
              </span>
              <b className={`ck-score ck-num ${scoreClass(v.score)}`}>{v.score}</b>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const plan = (
    <div className="ck-stack">
      <div className="ck-card ck-selma-hero">
        <img src={selma} alt="Selma" />
        <div>
          <strong>
            PLANO DE AÇÃO <Beta />
          </strong>
          <h2>O próximo passo da sua frota começa aqui.</h2>
        </div>
      </div>
      <button className="ck-btn" onClick={() => setChatOpen(true)}>
        <MessageSquare size={17} /> Conversar com a Selma
      </button>
      <div className="ck-card ck-saving">
        <div>
          <small>Potencial de economia</small>
          <b className="ck-num">12%</b>
        </div>
        <small>no consumo de diesel, se as 3 ações forem concluídas</small>
      </div>
      <div className="ck-prog">
        {done.length} de 3 concluídas
        <span>
          <span style={{ width: `${(done.length / 3) * 100}%` }} />
        </span>
      </div>
      <div className="ck-tasks">
        {tasks.map((t, i) => {
          const d = done.includes(i);
          return (
            <article key={t.title} className={`ck-card ck-task ${d ? "done" : ""}`}>
              <div className="ck-row">
                <span className="ck-n ck-num">0{i + 1}</span>
                <span className="ck-tag">{d ? "Concluída" : t.tag}</span>
              </div>
              <h3>{i === 0 ? `${t.title} ${byId(hotId).driver}` : t.title}</h3>
              <p>{t.desc}</p>
              <div className="ck-impact">
                <small>{t.metric}</small>
                <b className="ck-num">{t.from}</b>
                <ChevronRight size={16} />
                <b className="ck-num ck-to">{t.to}</b>
              </div>
              <button
                className="ck-check"
                onClick={() =>
                  setDone((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))
                }
              >
                <Check size={16} />
                {d ? "Concluída · desfazer" : "Marcar como concluída"}
              </button>
            </article>
          );
        })}
      </div>
      <p className="ck-note">
        <ShieldCheck size={16} /> Recomendações demonstrativas. A decisão final é sempre do gestor.
      </p>
    </div>
  );

  const grupoSel = toolGroup ? toolGroups.find((g) => g.name === toolGroup) : undefined;
  const ferramentaSel = grupoSel && toolSel ? FERRAMENTAS[grupoSel.name]?.[toolSel] : undefined;

  const abrirFerramenta = (grupo: string, nome: string) => {
    if (nome === "Plano de ação") {
      navigate({ to: "/plano" });
      return;
    }
    if (nome === "Selma") {
      setChatOpen(true);
      return;
    }
    setToolGroup(grupo);
    setToolSel(nome);
  };

  /* Linhas vindas do app do motorista (registros reais do dia, no mesmo navegador) */
  const linhasDoApp = (nome: string): string[][] => {
    if (typeof window === "undefined" || client.shift !== 0) return [];
    const dia = todayKey();
    if (nome === "Checklist") {
      const reg = loadJSON<{
        enviadoEm: string;
        respostas: Record<string, string>;
        fotos: string[];
      } | null>(`ss-drv-checklist:${dia}`, null);
      if (!reg) return [];
      const probs = Object.values(reg.respostas).filter((v) => v === "nok").length;
      return [
        [
          "SS-1038 · João Silva (app)",
          probs > 0 ? "Atenção" : "OK",
          probs > 0 ? `${probs} item(ns)` : "nenhum",
          String(reg.fotos.length),
          reg.enviadoEm,
        ],
      ];
    }
    if (nome === "Jornada, escala e ponto") {
      const batidas = loadJSON<{ hora: string }[]>(`ss-drv-ponto:${dia}`, []);
      if (batidas.length === 0) return [];
      const chk = loadJSON<{ enviadoEm: string } | null>(`ss-drv-checklist:${dia}`, null);
      return [
        [
          "João Silva (app)",
          "06:00 – 15:20",
          batidas.map((b) => b.hora).join(" · "),
          chk ? `Enviado ${chk.enviadoEm}` : "Pendente",
        ],
      ];
    }
    return [];
  };

  const tools =
    grupoSel && toolSel && ferramentaSel ? (
      <div className="ck-stack">
        <div>
          <button className="ck-chip" onClick={() => setToolSel(null)}>
            <ChevronLeft size={14} /> {grupoSel.name}
          </button>
        </div>
        {BETA_TOOLS.has(`${grupoSel.name}/${toolSel}`) && (
          <p className="ck-note">
            <Beta /> Tela de demonstração: esta função ainda não funciona com dados reais.
          </p>
        )}
        <div className="ck-tiles">
          {ferramentaSel.kpis.map((k) => (
            <div key={k.label} className="ck-tile">
              <small>{k.label}</small>
              <b className="ck-num" style={{ fontSize: 20 }}>
                {k.valor}
              </b>
              {k.delta && <small className={k.bom ? "ck-up" : ""}>{k.delta}</small>}
            </div>
          ))}
        </div>
        <section className="ck-card ck-dtable">
          <table>
            <thead>
              <tr>
                {ferramentaSel.colunas.map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...linhasDoApp(toolSel), ...ferramentaSel.linhas].map((l, i) => (
                <tr key={i}>
                  {l.map((c, j) => (
                    <td key={j}>{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        {ferramentaSel.nota && (
          <small className="ck-note">
            <Activity size={13} /> {ferramentaSel.nota}
          </small>
        )}
        <small className="ck-note">
          <ShieldCheck size={13} /> Dados demonstrativos, sem conexão com a operação real.
        </small>
      </div>
    ) : grupoSel ? (
      <div className="ck-stack">
        <div>
          <button
            className="ck-chip"
            onClick={() => {
              setToolGroup(null);
              setToolSel(null);
            }}
          >
            <ChevronLeft size={14} /> Todas as ferramentas
          </button>
        </div>
        <div className="ck-apps">
          {grupoSel.items.map((i) => (
            <button key={i} className="ck-app" onClick={() => abrirFerramenta(grupoSel.name, i)}>
              <span className="ck-vi">
                <grupoSel.icon size={20} />
              </span>
              <strong>{i}</strong>
              {BETA_TOOLS.has(`${grupoSel.name}/${i}`) && <Beta />}
            </button>
          ))}
        </div>
      </div>
    ) : (
      <div className="ck-apps">
        <button className="ck-app" onClick={() => setChatOpen(true)}>
          <span className="ck-vi">
            <MessageSquare size={20} />
          </span>
          <strong>Chat com a Selma</strong>
          <small>assistente de IA</small>
        </button>
        <Link to="/conducao" className="ck-app">
          <span className="ck-vi">
            <Gauge size={20} />
          </span>
          <strong>Condução</strong>
          <small>no aplicativo</small>
        </Link>
        {toolGroups.map((g) => (
          <button
            key={g.name}
            className="ck-app"
            onClick={() =>
              g.items.length > 1 ? setToolGroup(g.name) : abrirFerramenta(g.name, g.items[0]!)
            }
          >
            <span className="ck-vi">
              <g.icon size={20} />
            </span>
            <strong>{g.name}</strong>
            <small>
              {g.items.length} {g.items.length === 1 ? "ferramenta" : "ferramentas"}
            </small>
          </button>
        ))}
      </div>
    );

  const screens: Record<string, { node: ReactNode; title: string; sub: string; key: string }> = {
    "Visão geral": {
      node: home,
      title: "Visão geral",
      sub: "Inteligência que move sua frota",
      key: "home",
    },
    "Mapa ao vivo": {
      node: map,
      title: "Mapa ao vivo",
      sub: "Mapa real, posições de exemplo",
      key: "map",
    },
    "Minha frota": {
      node: fleet,
      title: "Frota",
      sub: `Amostra de 6 dos ${total(client)} veículos`,
      key: "fleet",
    },
    Condução: {
      node: driving,
      title: "Condução",
      sub: `Últimos ${dias} dias, até ontem`,
      key: "driving",
    },
    "Plano de ação": { node: plan, title: "Selma", sub: "Plano de ação da semana", key: "plan" },
    Mais: {
      node: tools,
      title: toolSel ?? grupoSel?.name ?? "Mais",
      sub: toolSel
        ? `${grupoSel?.name} · dados demonstrativos`
        : grupoSel
          ? "Escolha a ferramenta"
          : "Todas as ferramentas da plataforma SS",
      key: "tools",
    },
  };
  const scr = screens[view] ?? screens["Visão geral"]!;

  /* ---------------- painéis ---------------- */
  const vehicle = vehicleId ? byId(vehicleId) : null;
  const vehiclePanel =
    vehicle &&
    (() => {
      const v = vehicle;
      const on = v.st === "mov" || v.st === "stop";
      const isHot = v.id === hotId && hot;
      const R = 104,
        cx = 150,
        cy = 128,
        st0 = Math.PI * 0.8,
        sw = Math.PI * 1.4,
        f = Math.min(v.spd / 120, 1);
      const pt = (a: number): [number, number] => [cx + R * Math.cos(a), cy + R * Math.sin(a)];
      const arc = (fr: number) => {
        const [x0, y0] = pt(st0),
          [x1, y1] = pt(st0 + sw * fr);
        return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 ${sw * fr > Math.PI ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      };
      const lim = pt(st0 + (sw * 80) / 120);
      const phone = `(11) 98${v.id.slice(3)}-4417`;
      const tl: [string, string, boolean?][] =
        v.st === "mov"
          ? [
              ["05:42", "Ignição ligada · garagem"],
              ["06:10", "Saída do pátio"],
              ["08:31", "Frenagem brusca · 52 → 18 km/h", true],
              ["09:41", `Em trânsito · ${v.loc}`],
            ]
          : v.st === "stop"
            ? [
                ["05:30", "Ignição ligada"],
                ["08:20", "Chegada ao centro de distribuição"],
                ["09:03", "Motor ligado parado · 38 min", true],
              ]
            : v.st === "off"
              ? [
                  ["07:15", "Saída da garagem"],
                  ["07:39", "Última posição recebida", true],
                ]
              : [
                  ["ontem", "Entrada na oficina central"],
                  ["08:00", "Revisão de freios em andamento", true],
                ];
      return (
        <Panel title={v.id} sub={v.model} onClose={() => setVehicleId(null)} actions={ThemeBtn}>
          <div className="ck-dhead">
            <div className="ck-plate">
              <span>BRASIL</span>
              <b>{platefmt(v.plate)}</b>
            </div>
            <div>
              <span className="ck-pill">
                <i className="ck-d" style={{ background: ST[v.st].c }} />
                {ST[v.st].l}
              </span>
              <p>Atualizado {v.upd}</p>
            </div>
          </div>
          <div className="ck-card">
            <div className="ck-speedo">
              <svg viewBox="0 0 300 236" aria-hidden="true">
                <path
                  d={arc(1)}
                  fill="none"
                  stroke="var(--ck-card2)"
                  strokeWidth="14"
                  strokeLinecap="round"
                />
                {f > 0 && (
                  <path
                    d={arc(f)}
                    fill="none"
                    stroke={isHot ? "var(--ck-crit)" : "var(--ck-green)"}
                    strokeWidth="14"
                    strokeLinecap="round"
                  />
                )}
                {[0, 20, 40, 60, 80, 100, 120].map((k) => {
                  const a = st0 + (sw * k) / 120,
                    c = Math.cos(a),
                    s = Math.sin(a);
                  return (
                    <g key={k}>
                      <line
                        x1={cx + (R + 12) * c}
                        y1={cy + (R + 12) * s}
                        x2={cx + (R + 18) * c}
                        y2={cy + (R + 18) * s}
                        stroke="var(--ck-tick)"
                        strokeWidth="2"
                      />
                      <text
                        x={cx + (R + 30) * c}
                        y={cy + (R + 30) * s + 4}
                        textAnchor="middle"
                        fontSize="10"
                        fontFamily="Barlow Semi Condensed, system-ui"
                        fill="var(--ck-mut)"
                      >
                        {k}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx={lim[0]}
                  cy={lim[1]}
                  r="5"
                  fill="var(--ck-warn)"
                  stroke="var(--ck-card)"
                  strokeWidth="2"
                />
              </svg>
              <div className="ck-speedo-r">
                <b className="ck-num">{v.spd}</b>
                <small>km/h · limite 80</small>
              </div>
            </div>
            <div className="ck-ro">
              <div>
                <small>
                  Rotação
                  <Beta />
                </small>
                <b className="ck-num">{on ? v.rpm.toLocaleString("pt-BR") : "—"}</b>
              </div>
              <div>
                <small>
                  Diesel
                  <Beta />
                </small>
                <b className="ck-num">{v.fuel}%</b>
              </div>
              <div>
                <small>
                  Motor
                  <Beta />
                </small>
                <b className="ck-num">{on ? `${v.temp}°` : "—"}</b>
              </div>
              <div>
                <small>Consumo</small>
                <b className="ck-num">{fmt(v.kml)}</b>
              </div>
            </div>
          </div>
          <div className="ck-card ck-driver">
            <span className="ck-av">{initials(v.driver)}</span>
            <div>
              <strong>{v.driver}</strong>
              <small>{phone}</small>
            </div>
            <b className={`ck-score ck-num ${scoreClass(v.score)}`}>{v.score}</b>
          </div>
          <div className="ck-two">
            <button className="ck-btn ghost" onClick={() => copy(phone)}>
              <Copy size={16} /> Copiar telefone
            </button>
            <button
              className="ck-btn"
              onClick={() => setToast(`Mensagem enviada a ${v.driver} (exemplo)`)}
            >
              <MessageSquare size={16} /> Mensagem <Beta />
            </button>
          </div>
          <div className="ck-card ck-pad">
            <div className="ck-row">
              <span>Faixas de condução hoje</span>
              <span className="ck-num" style={{ fontSize: 15 }}>
                {v.km} km
              </span>
            </div>
            <div className="ck-bands">
              <span style={{ flex: v.green, background: "var(--ck-green)" }} />
              <span style={{ flex: v.yellow, background: "var(--ck-warn)" }} />
              <span style={{ flex: v.red, background: "var(--ck-crit)" }} />
            </div>
            <div className="ck-bands-l">
              <span>
                <b>{v.green}%</b> verde
              </span>
              <span>
                <b>{v.yellow}%</b> amarela
              </span>
              <span>
                <b>{v.red}%</b> vermelha
              </span>
            </div>
          </div>
          <div className="ck-card ck-pad">
            <div className="ck-sec" style={{ margin: "0 0 12px" }}>
              <span>LINHA DO TEMPO</span>
            </div>
            {tl.map(([time, txt, w]) => (
              <div key={time + txt} className={`ck-tl ${w ? "w" : ""}`}>
                <time>{time}</time>
                <i />
                <span>{txt}</span>
              </div>
            ))}
          </div>
          <button className="ck-btn ghost" onClick={() => showOnMap(v.id)}>
            <MapIcon size={16} /> Ver no mapa
          </button>
        </Panel>
      );
    })();

  const alertsPanel = alertsOpen && (
    <Panel
      title="Alertas"
      sub={`${openAlerts.length} em aberto`}
      onClose={() => setAlertsOpen(false)}
      actions={ThemeBtn}
    >
      <p className="ck-note">Ao marcar como visto, vale para todos os usuários deste cliente.</p>
      {openAlerts.length === 0 && (
        <p className="ck-empty">Tudo visto. Novos eventos aparecem aqui.</p>
      )}
      {openAlerts.map((a) => (
        <article key={a.id} className={`ck-card ck-al ${a.sev}`}>
          <div className="ck-al-top">
            <span className="ck-sev">
              {{ crit: "CRÍTICO", warn: "ATENÇÃO", info: "AVISO" }[a.sev]}
            </span>
            <span>
              {a.v} · {a.w}
            </span>
          </div>
          <strong>{a.t}</strong>
          <p>
            {a.d} Motorista: {byId(a.v).driver}.
          </p>
          <div className="ck-two">
            <button
              className="ck-btn sm"
              onClick={() => {
                setTreated((p) => [...p, a.id]);
                setToast("Alerta marcado como visto");
              }}
            >
              <Check size={14} /> Marcar visto
            </button>
            <button
              className="ck-btn sm ghost"
              onClick={() => {
                setAlertsOpen(false);
                setVehicleId(a.v);
              }}
            >
              Ver veículo
            </button>
          </div>
          <button
            className="ck-btn sm ghost"
            style={{ width: "100%", marginTop: 8 }}
            disabled={avisados.includes(a.id)}
            onClick={() => {
              setAvisados((p) => [...p, a.id]);
              setToast(`Aviso por e-mail a ${byId(a.v).driver} (exemplo)`);
            }}
          >
            <Mail size={14} />{" "}
            {avisados.includes(a.id) ? "Motorista avisado" : "Avisar motorista por e-mail"}
          </button>
        </article>
      ))}
      {treated.length > 0 && (
        <div className="ck-sec">
          <span>VISTOS HOJE</span>
        </div>
      )}
      {alerts
        .filter((a) => treated.includes(a.id))
        .map((a) => (
          <article key={a.id} className="ck-card ck-al done">
            <div className="ck-al-top">
              <span className="ck-sev">VISTO</span>
              <span>
                {a.v} · {a.w}
              </span>
            </div>
            <strong>{a.t}</strong>
          </article>
        ))}
    </Panel>
  );

  return (
    <div className="cockpit" data-mode={mode}>
      <aside className="ck-side" aria-label="Menu principal">
        <Link to="/" className="ck-brand">
          <i>
            <span>SS</span>
          </i>
          SS<em>Telemática</em>
        </Link>
        {ClientBtn}
        <nav>
          {nav.map((n) => (
            <Link
              key={n.path}
              to={n.path}
              className={view === n.name ? "ck-navi active" : "ck-navi"}
            >
              {n.icon ? <n.icon size={19} /> : <img src={selma} alt="" />}
              <span>{n.icon ? n.name : "Selma · plano de ação"}</span>
              {!n.icon && pending > 0 && <em>{pending}</em>}
            </Link>
          ))}
          <Link to="/mais" className={view === "Mais" ? "ck-navi active" : "ck-navi"}>
            <Grip size={19} />
            <span>Mais</span>
          </Link>
        </nav>
        <div className="ck-side-foot">
          <button className="ck-navi" onClick={sair}>
            <LogOut size={19} />
            <span>Sair</span>
          </button>
          <div className="ck-profile">
            <span className="ck-av">
              {userName
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)}
            </span>
            <div>
              <strong>{userName}</strong>
              <small>{user?.ss ? "Equipe SS" : `Gestor · ${client.name}`}</small>
            </div>
          </div>
        </div>
      </aside>

      <div className="ck-main">
        <header className="ck-head">
          {ClientBtn ? (
            <div className="ck-mobile" style={{ minWidth: 0 }}>
              {ClientBtn}
            </div>
          ) : (
            <Link to="/" className="ck-brand ck-mobile">
              <i>
                <span>SS</span>
              </i>
              SS<em>Telemática</em>
            </Link>
          )}
          <div className="ck-title">
            <h1>{scr.title}</h1>
            <small>{scr.sub}</small>
          </div>
          <div className="ck-actions">
            <span className="ck-live ck-desk">
              <i />
              Operação conectada
            </span>
            {ThemeBtn}
            {BellBtn}
            <button className="ck-hb ck-mobile" onClick={sair} aria-label="Sair">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main className={`ck-content ck-view-${scr.key}`}>
          {scr.key !== "home" && scr.key !== "map" && (
            <div className="ck-mtitle">
              <h1>{scr.title}</h1>
              <small>{scr.sub}</small>
            </div>
          )}
          {scr.node}
          {scr.key !== "map" && (
            <footer className="ck-foot">
              SS Telemática · Dados de exemplo, sem conexão com a operação real.
            </footer>
          )}
        </main>
      </div>

      <nav className="ck-tabbar" aria-label="Navegação do aplicativo">
        {tabs.map((n) => {
          const active = view === n.name;
          return n.icon ? (
            <Link key={n.path} to={n.path} aria-current={active ? "page" : undefined}>
              <n.icon size={22} />
              {n.short}
            </Link>
          ) : (
            <Link
              key={n.path}
              to={n.path}
              className="ck-tab-selma"
              aria-current={active ? "page" : undefined}
              aria-label="Selma, plano de ação"
            >
              <img src={selma} alt="" />
              {pending > 0 && <em>{pending}</em>}Selma
            </Link>
          );
        })}
      </nav>

      {vehiclePanel}
      {alertsPanel}
      {chatOpen && <SelmaChat perfil="gestor" onClose={() => setChatOpen(false)} />}
      {toast && (
        <div className="ck-toast" role="status">
          <Check size={16} /> {toast}
        </div>
      )}
    </div>
  );
}

function Panel({
  title,
  sub,
  onClose,
  actions,
  children,
}: {
  title: string;
  sub?: string;
  onClose: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="ck-panel-wrap" onClick={onClose}>
      <section
        className="ck-panel"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="ck-panel-h">
          <button className="ck-hb ck-back" onClick={onClose} aria-label="Voltar">
            <ChevronLeft size={20} />
          </button>
          <div>
            <h2>{title}</h2>
            {sub && <small>{sub}</small>}
          </div>
          <div className="ck-actions">
            {actions}
            <button className="ck-hb ck-x" onClick={onClose} aria-label="Fechar">
              <X size={19} />
            </button>
          </div>
        </header>
        <div className="ck-panel-b">{children}</div>
      </section>
    </div>
  );
}
