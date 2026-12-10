import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  Bell,
  Bus,
  CalendarClock,
  Check,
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
  mx: number;
  my: number;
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
const COUNT: Partial<Record<Filter, number>> = { all: 128, mov: 86, stop: 26, off: 16 };
const vehicles: Vehicle[] = [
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
    loc: "Rod. Presidente Dutra, km 154",
    upd: "há 30 s",
    bus: false,
    mx: 286,
    my: 362,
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
    loc: "Rod. Anhanguera, km 98",
    upd: "há 30 s",
    bus: true,
    mx: 132,
    my: 205,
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
    loc: "Centro de distribuição, Campinas",
    upd: "há 1 min",
    bus: false,
    mx: 84,
    my: 156,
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
    loc: "Av. Brasil, São Paulo",
    upd: "há 30 s",
    bus: true,
    mx: 212,
    my: 440,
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
    loc: "Oficina central, Jundiaí",
    upd: "há 3 h",
    bus: false,
    mx: 172,
    my: 282,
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
    loc: "Rod. Castello Branco, km 41",
    upd: "há 2 h",
    bus: true,
    mx: 104,
    my: 404,
  },
];
const tasks = [
  {
    title: "Treinar motorista João Silva",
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
const alerts: Alert[] = [
  {
    id: 1,
    sev: "crit",
    icon: TriangleAlert,
    v: "SS-1038",
    t: "Excesso de velocidade",
    d: "97 km/h em trecho de 80 km/h na Rod. Anhanguera.",
    w: "há 4 min",
  },
  {
    id: 2,
    sev: "crit",
    icon: Activity,
    v: "SS-1038",
    t: "3 frenagens bruscas em 10 min",
    d: "Ônibus com passageiros, sentido Campinas.",
    w: "há 9 min",
  },
  {
    id: 3,
    sev: "warn",
    icon: Fuel,
    v: "SS-1042",
    t: "Motor ligado parado há 38 min",
    d: "Ociosidade no CD Campinas. Cerca de 1,4 L de diesel.",
    w: "há 12 min",
  },
  {
    id: 4,
    sev: "warn",
    icon: Signal,
    v: "SS-1080",
    t: "Sem sinal há 2 horas",
    d: "Última posição na Rod. Castello Branco, km 41.",
    w: "há 2 h",
  },
  {
    id: 5,
    sev: "info",
    icon: Wrench,
    v: "SS-1061",
    t: "Em manutenção",
    d: "Previsão de liberação hoje às 16h, oficina central de Jundiaí.",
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
  { icon: FileText, name: "Relatórios", items: ["Operacionais", "Telemetria", "Central de relatórios"] },
  { icon: Leaf, name: "Emissão de CO₂", items: ["Painel de emissões"] },
  { icon: LifeBuoy, name: "Suporte", items: ["Selma", "Central de ajuda"] },
];

/* Estado compartilhado entre as rotas (cada rota monta o componente de novo) */
const shared: Record<string, unknown> = {};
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

const byId = (id: string) => vehicles.find((v) => v.id === id)!;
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
  const [done, setDone] = useShared<number[]>("done", []);
  const [treated, setTreated] = useShared<number[]>("treated", []);
  const [filter, setFilter] = useShared<Filter>("filter", "all");
  const [sel, setSel] = useShared<string>("sel", "SS-1038");
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(1);
  const [vehicleId, setVehicleId] = useState<string | null>(null);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [toolGroup, setToolGroup] = useState<string | null>(null);
  const [toolSel, setToolSel] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const userName = (typeof window !== "undefined" && getUser()?.name) || "Douglas Morais";
  const sair = () => {
    logout();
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
  const hot = !treated.includes(1);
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
    setSel(id);
    setFilter("all");
    setVehicleId(null);
    navigate({ to: "/mapa" });
  };

  const ThemeBtn = null;
  const BellBtn = (
    <button className="ck-hb" onClick={() => setAlertsOpen(true)} aria-label="Alertas">
      <Bell size={19} />
      {openAlerts.length > 0 && <span className="ck-dot" />}
    </button>
  );

  const vRow = (v: Vehicle) => {
    const isHot = v.id === "SS-1038" && hot;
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
            Bom dia, <b>Douglas</b>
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
              d={semi(150, 150, 112, 112 / 128)}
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
            <b className="ck-num">112</b>
            <small>de 128 veículos em operação</small>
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
              <small>SS-1038 · João Silva · Anhanguera</small>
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
              92<em>/100</em>
            </b>
            <div className="ck-bar" style={{ marginTop: 14 }}>
              <span style={{ width: "92%" }} />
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

  const roads = [
    "M212 440 C185 350 150 270 84 150 L50 -10",
    "M220 436 C205 345 175 262 104 140 L80 -10",
    "M212 440 C255 405 300 360 360 315",
    "M212 440 C150 425 95 410 -10 402",
    "M212 440 C230 340 255 210 300 -10",
    "M212 440 C220 500 230 560 240 640",
  ];
  const selected = byId(sel);
  const map = (
    <div className="ck-mapbox">
      <svg
        className="ck-map"
        viewBox="0 0 340 620"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="Mapa ilustrativo da região de São Paulo"
      >
        <g transform={`translate(${170 - 170 * zoom} ${300 - 300 * zoom}) scale(${zoom})`}>
          <rect x="-400" y="-200" width="1140" height="1020" fill="var(--ck-land)" />
          <path
            d="M150 520 C190 500 240 510 270 540 C300 570 260 640 200 640 C150 640 120 560 150 520z"
            fill="var(--ck-water)"
          />
          <path d="M20 250 C40 240 70 245 70 262 C70 280 40 284 26 276z" fill="var(--ck-water)" />
          <g fill="none" strokeLinecap="round">
            <g stroke="var(--ck-road2)" strokeWidth="10">
              {roads.map((d) => (
                <path key={d} d={d} />
              ))}
              <circle cx="212" cy="440" r="42" />
            </g>
            <g stroke="var(--ck-road)" strokeWidth="6">
              {roads.map((d) => (
                <path key={d} d={d} />
              ))}
              <circle cx="212" cy="440" r="42" />
            </g>
            <path
              d="M84 156 C120 200 140 240 172 282 S200 380 212 440"
              stroke="var(--ck-cyan)"
              strokeWidth="3.5"
              strokeDasharray="5 5"
            />
          </g>
          <g
            fontFamily="Inter, system-ui, sans-serif"
            fontSize="10"
            fontWeight="700"
            fill="var(--ck-label)"
            letterSpacing=".06em"
          >
            <text x="18" y="132">
              CAMPINAS
            </text>
            <text x="186" y="262">
              JUNDIAÍ
            </text>
            <text x="232" y="474">
              SÃO PAULO
            </text>
            <text x="10" y="388">
              SOROCABA
            </text>
            <text x="270" y="300">
              S. J. CAMPOS
            </text>
          </g>
          {vehicles.filter(matches).map((v) => {
            const on = v.id === sel;
            const col = v.id === "SS-1038" && hot ? "var(--ck-crit)" : ST[v.st].c;
            return (
              <g
                key={v.id}
                className="ck-pin"
                tabIndex={0}
                role="button"
                aria-label={`${v.id}, ${ST[v.st].l}`}
                onClick={() => setSel(v.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setSel(v.id)}
              >
                {on && <circle cx={v.mx} cy={v.my} r="26" fill={col} opacity=".22" />}
                <circle
                  cx={v.mx}
                  cy={v.my}
                  r={on ? 16 : 13}
                  fill={col}
                  stroke="var(--ck-card)"
                  strokeWidth="3"
                />
                <text
                  x={v.mx}
                  y={v.my + 4}
                  textAnchor="middle"
                  fontFamily="Barlow Semi Condensed, system-ui"
                  fontWeight="700"
                  fontSize={on ? 12 : 10.5}
                  fill="#fff"
                >
                  {v.st === "mov" ? v.spd : v.st === "stop" ? "P" : v.st === "maint" ? "M" : "—"}
                </text>
                {on && (
                  <g transform={`translate(${v.mx} ${v.my - 30})`}>
                    <rect x="-34" y="-11" width="68" height="21" rx="10.5" fill="var(--ck-fg)" />
                    <text
                      textAnchor="middle"
                      y="4"
                      fontFamily="Barlow Semi Condensed, system-ui"
                      fontSize="12"
                      fontWeight="700"
                      fill="var(--ck-bg)"
                    >
                      {v.id}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div className="ck-maptop">
        {searchBox("Buscar placa, veículo ou motorista")}
        {chips}
      </div>
      <div className="ck-zoom">
        <button onClick={() => setZoom((z) => Math.min(1.9, z + 0.3))} aria-label="Aproximar">
          +
        </button>
        <button onClick={() => setZoom((z) => Math.max(1, z - 0.3))} aria-label="Afastar">
          −
        </button>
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
              <small>diesel</small>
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
              <MessageSquare size={16} /> Mensagem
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
  const driving = (
    <div className="ck-cols">
      <div className="ck-col">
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
              d={semi(150, 150, 112, 0.92)}
              fill="none"
              stroke="var(--ck-green)"
              strokeWidth="16"
              strokeLinecap="round"
            />
          </svg>
          <div className="ck-gc">
            <b className="ck-num">92</b>
            <small>nota da frota · ▲ 5 pontos</small>
          </div>
        </div>
        <div className="ck-card ck-pad">
          <div className="ck-row">
            <span>Faixas de condução</span>
            <span className="ck-wn">meta 75% na verde</span>
          </div>
          <div className="ck-bands">
            <span style={{ flex: 62, background: "var(--ck-green)" }} />
            <span style={{ flex: 27, background: "var(--ck-warn)" }} />
            <span style={{ flex: 11, background: "var(--ck-crit)" }} />
          </div>
          <div className="ck-bands-l">
            <span>
              <b>62%</b> verde
            </span>
            <span>
              <b>27%</b> amarela
            </span>
            <span>
              <b>11%</b> vermelha
            </span>
          </div>
        </div>
        <div className="ck-card ck-kp">
          <div>
            <small>Frenagens bruscas</small>
            <b className="ck-num">
              24<em>eventos</em>
            </b>
            <span className="ck-up ck-block">▼ 18% no período</span>
          </div>
          <div>
            <small>Tempo ocioso</small>
            <b className="ck-num">
              8,2<em>%</em>
            </b>
            <span className="ck-up ck-block">▼ 3% no período</span>
          </div>
          <div>
            <small>Excessos de velocidade</small>
            <b className="ck-num">
              7<em>eventos</em>
            </b>
            <span className="ck-dn ck-block">▲ 2 no período</span>
          </div>
          <div>
            <small>Acelerações bruscas</small>
            <b className="ck-num">
              31<em>eventos</em>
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
          <strong>AI OPS ADVISER</strong>
          <h2>O próximo passo da sua frota começa aqui.</h2>
        </div>
      </div>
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
              <h3>{t.title}</h3>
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
  const ferramentaSel =
    grupoSel && toolSel ? FERRAMENTAS[grupoSel.name]?.[toolSel] : undefined;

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
    if (typeof window === "undefined") return [];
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
      sub: "Posições demonstrativas · a cada 30 s",
      key: "map",
    },
    "Minha frota": {
      node: fleet,
      title: "Frota",
      sub: "Amostra de 6 dos 128 veículos",
      key: "fleet",
    },
    Condução: { node: driving, title: "Condução", sub: "Últimos 7 dias", key: "driving" },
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
      const isHot = v.id === "SS-1038" && hot;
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
                <small>Rotação</small>
                <b className="ck-num">{on ? v.rpm.toLocaleString("pt-BR") : "—"}</b>
              </div>
              <div>
                <small>Diesel</small>
                <b className="ck-num">{v.fuel}%</b>
              </div>
              <div>
                <small>Motor</small>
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
              <MessageSquare size={16} /> Mensagem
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
      {openAlerts.length === 0 && (
        <p className="ck-empty">Tudo tratado. Novos eventos chegam aqui e por notificação.</p>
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
                setToast("Alerta marcado como tratado");
              }}
            >
              <Check size={14} /> Tratado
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
        </article>
      ))}
      {treated.length > 0 && (
        <div className="ck-sec">
          <span>TRATADOS HOJE</span>
        </div>
      )}
      {alerts
        .filter((a) => treated.includes(a.id))
        .map((a) => (
          <article key={a.id} className="ck-card ck-al done">
            <div className="ck-al-top">
              <span className="ck-sev">TRATADO</span>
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
              <small>Gestor de frota</small>
            </div>
          </div>
        </div>
      </aside>

      <div className="ck-main">
        <header className="ck-head">
          <Link to="/" className="ck-brand ck-mobile">
            <i>
              <span>SS</span>
            </i>
            SS<em>Telemática</em>
          </Link>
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
