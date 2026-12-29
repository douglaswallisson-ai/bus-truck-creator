import { Link, useNavigate } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  Bus,
  CalendarClock,
  ChevronLeft,
  ChevronsUpDown,
  FileText,
  FolderCog,
  Gauge,
  Grip,
  LayoutGrid,
  Leaf,
  LifeBuoy,
  LogOut,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Wrench,
  X,
} from "lucide-react";
import selma from "@/assets/selma-portrait.png";
import { monogram } from "@/lib/clients";

/* Moldura do app do gestor (menu, topo, barra de baixo e painel), igual na demonstração e com dados reais. */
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
export const toolGroups = [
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

const PaineisCtx = createContext<HTMLElement | null>(null);
/** Painéis e avisos ficam fora da área de rolagem, por cima de tudo. */
export function Portal({ children }: { children: ReactNode }) {
  const alvo = useContext(PaineisCtx);
  return alvo ? createPortal(children, alvo) : null;
}

export function semi(cx: number, cy: number, r: number, f: number) {
  const a = Math.PI * (1 - f);
  return `M${cx - r} ${cy} A${r} ${r} 0 0 1 ${(cx + r * Math.cos(a)).toFixed(1)} ${(cy - r * Math.sin(a)).toFixed(1)}`;
}

export function GestorShell({
  view,
  title,
  sub,
  viewKey,
  userName,
  userSub,
  clientName,
  trocarCliente,
  temAlerta,
  pending = 0,
  demo = false,
  onAlertas,
  onSair,
  children,
}: {
  view: string;
  title: string;
  sub: string;
  viewKey: string;
  userName: string;
  userSub: string;
  clientName: string;
  trocarCliente: boolean;
  temAlerta: boolean;
  pending?: number;
  demo?: boolean;
  onAlertas: () => void;
  onSair: () => void;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [paineis, setPaineis] = useState<HTMLElement | null>(null);
  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light"; // o app usa somente o tema claro
  }, []);
  const ClientBtn = trocarCliente ? (
    <button
      className="ck-client"
      onClick={() => navigate({ to: "/clientes" })}
      aria-label={`Cliente ${clientName}. Trocar cliente`}
    >
      <span className="cl-mono">{monogram(clientName)}</span>
      <span>
        <strong>{clientName}</strong>
        <small>Trocar cliente</small>
      </span>
      <ChevronsUpDown size={15} style={{ flex: "none", color: "var(--ck-mut)" }} />
    </button>
  ) : null;

  return (
    <PaineisCtx.Provider value={paineis}>
      <div className="cockpit" data-mode="light">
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
            <button className="ck-navi" onClick={onSair}>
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
                <small>{userSub}</small>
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
              <h1>{title}</h1>
              <small>{sub}</small>
            </div>
            <div className="ck-actions">
              <span className="ck-live ck-desk">
                <i />
                {demo ? "Demonstração" : "Dados da plataforma"}
              </span>
              <button className="ck-hb" onClick={onAlertas} aria-label="Alertas">
                <Bell size={19} />
                {temAlerta && <span className="ck-dot" />}
              </button>
              <button className="ck-hb ck-mobile" onClick={onSair} aria-label="Sair">
                <LogOut size={18} />
              </button>
            </div>
          </header>
          <main className={`ck-content ck-view-${viewKey}`}>
            {viewKey !== "home" && viewKey !== "map" && (
              <div className="ck-mtitle">
                <h1>{title}</h1>
                <small>{sub}</small>
              </div>
            )}
            {children}
            {viewKey !== "map" && (
              <footer className="ck-foot">
                {demo
                  ? "SS Telemática · Dados de exemplo, sem conexão com a operação real."
                  : "SS Telemática"}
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

        <div ref={setPaineis} style={{ display: "contents" }} />
      </div>
    </PaineisCtx.Provider>
  );
}

export function Panel({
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
