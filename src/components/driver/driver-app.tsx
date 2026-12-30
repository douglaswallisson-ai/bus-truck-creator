import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Camera,
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Gauge,
  Home,
  ImagePlus,
  LogOut,
  MessageSquare,
  Navigation,
  QrCode,
  ScanFace,
  Trash2,
  TriangleAlert,
  Trophy,
  Truck,
  X,
} from "lucide-react";
import selma from "@/assets/selma-portrait.png";
import { Marca } from "@/components/marca";
import { getUser, loadJSON, logout, saveJSON, todayKey } from "@/lib/auth";
import { Beta } from "@/components/beta";
import { SelmaChat } from "@/components/selma-chat";
import {
  CHECKLIST,
  CONDUCAO,
  DRIVER,
  EVENTOS,
  INDICADORES,
  MIN_TOP3,
  RANKING,
  TIPOS_BATIDA,
  VIAGEM,
  dicas,
  duracao,
  escalaSemana,
  folhaDoMes,
  resumoMes,
  saldo,
  type Batida,
  type ChecklistRegistro,
} from "./data";

/* ------------------------------------------------------------------ */
/* Infra: tema, toast e câmera                                         */
/* ------------------------------------------------------------------ */
const PERIODO = "Últimos 30 dias, até ontem";
const scoreClass = (s: number) => (s >= 88 ? "ck-good" : s >= 80 ? "ck-mid" : "ck-bad");

/* O app usa somente o tema claro */
function useMode() {
  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light";
  }, []);
  return "light" as const;
}

function useCamera(facing: "user" | "environment", active: boolean) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [err, setErr] = useState<string | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!active) return;
    setErr(null);
    let stream: MediaStream | null = null;
    let cancel = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: facing },
          audio: false,
        });
        if (cancel) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setOn(true);
      } catch {
        if (!cancel)
          setErr("Não foi possível abrir a câmera. Verifique a permissão de uso da câmera.");
      }
    })();
    return () => {
      cancel = true;
      setOn(false);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [facing, active]);
  return { videoRef, err, on };
}

function snap(video: HTMLVideoElement | ImageBitmap, size = 480): string {
  const c = document.createElement("canvas");
  const w = ("videoWidth" in video ? video.videoWidth : video.width) || size;
  const h = ("videoWidth" in video ? video.videoHeight : video.height) || size;
  const s = Math.min(1, size / Math.max(w, h));
  c.width = Math.round(w * s);
  c.height = Math.round(h * s);
  c.getContext("2d")?.drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.72);
}

const saudacao = () => {
  const h = new Date().getHours();
  return h < 5 || h >= 18 ? "Boa noite" : h < 12 ? "Bom dia" : "Boa tarde";
};

const agora = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
};

/* ------------------------------------------------------------------ */
/* Telas                                                               */
/* ------------------------------------------------------------------ */
type View = "home" | "checklist" | "ponto" | "escala" | "qr" | "selma" | "conducao" | "eventos";

const nav: { name: string; short: string; path: string; icon: typeof Home | null; view: View }[] = [
  { name: "Início", short: "Início", path: "/motorista", icon: Home, view: "home" },
  {
    name: "Minha escala",
    short: "Escala",
    path: "/motorista/escala",
    icon: CalendarDays,
    view: "escala",
  },
  { name: "Selma", short: "Selma", path: "/motorista/selma", icon: null, view: "selma" },
  {
    name: "Minha condução",
    short: "Condução",
    path: "/motorista/conducao",
    icon: Gauge,
    view: "conducao",
  },
  {
    name: "Meus eventos",
    short: "Eventos",
    path: "/motorista/eventos",
    icon: TriangleAlert,
    view: "eventos",
  },
];

/* Ainda não existem na plataforma: ficam no Início e no menu lateral, fora da barra de baixo */
const extras = [
  { name: "Checklist", path: "/motorista/checklist", icon: ClipboardCheck, view: "checklist" },
  { name: "Ponto", path: "/motorista/ponto", icon: Clock, view: "ponto" },
  { name: "Identificar veículo", path: "/motorista/qr", icon: QrCode, view: "qr" },
] as const;
const BETA_VIEWS = new Set<string>(["checklist", "ponto", "qr"]);

export function DriverApp({ view = "home" }: { view?: View }) {
  const navigate = useNavigate();
  const mode = useMode();
  const [toast, setToast] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [tick, setTick] = useState(0); // força releitura do localStorage
  const user = typeof window !== "undefined" ? getUser() : null;
  const nome = user?.name ?? DRIVER.nome;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const refresh = () => setTick((t) => t + 1);
  const dia = todayKey();
  const batidas = loadJSON<Batida[]>(`ss-drv-ponto:${dia}`, []);
  const checklist = loadJSON<ChecklistRegistro | null>(`ss-drv-checklist:${dia}`, null);
  const vinculo = loadJSON<{ veiculo: string; hora: string } | null>(`ss-drv-veiculo:${dia}`, null);
  void tick;

  const sair = () => {
    logout();
    navigate({ to: "/login" });
  };

  const screens: Record<View, { node: ReactNode; title: string; sub: string }> = {
    home: {
      node: <HomeScreen batidas={batidas} checklist={checklist} vinculo={vinculo} />,
      title: `${saudacao()}, ${nome.split(" ")[0]}`,
      sub: new Date().toLocaleDateString("pt-BR", {
        weekday: "long",
        day: "2-digit",
        month: "long",
      }),
    },
    checklist: {
      node: <ChecklistScreen registro={checklist} onSaved={refresh} setToast={setToast} />,
      title: "Checklist do veículo",
      sub: `${DRIVER.veiculo.modelo} · placa ${DRIVER.veiculo.placa}`,
    },
    ponto: {
      node: <PontoScreen batidas={batidas} onSaved={refresh} setToast={setToast} />,
      title: "Ponto digital",
      sub: "Demonstração: não vale como registro oficial",
    },
    escala: {
      node: <EscalaScreen batidasHoje={batidas} />,
      title: "Minha escala",
      sub: "Seus horários desta semana",
    },
    qr: {
      node: <QrScreen vinculo={vinculo} onSaved={refresh} setToast={setToast} />,
      title: "Identificar veículo",
      sub: "Aponte para o QR Code fixado no veículo",
    },
    selma: {
      node: <SelmaScreen onChat={() => setChatOpen(true)} />,
      title: "Selma",
      sub: "Dicas para a sua condução",
    },
    conducao: { node: <ConducaoScreen />, title: "Minha condução", sub: PERIODO },
    eventos: { node: <EventosScreen />, title: "Meus eventos", sub: PERIODO },
  };
  const scr = screens[view] ?? screens.home;

  return (
    <div className="cockpit ck-driver" data-mode={mode}>
      <aside className="ck-side" aria-label="Menu principal">
        <Link to="/motorista" className="ck-brand">
          <Marca />
        </Link>
        <nav>
          {nav.map((n) => (
            <Link
              key={n.path}
              to={n.path}
              activeOptions={{ exact: true }}
              className={view === n.view ? "ck-navi active" : "ck-navi"}
            >
              {n.icon ? <n.icon size={19} /> : <img src={selma} alt="" />}
              <span>{n.icon ? n.name : "Selma · dicas"}</span>
            </Link>
          ))}
          {extras.map((n) => (
            <Link
              key={n.path}
              to={n.path}
              activeOptions={{ exact: true }}
              className={view === n.view ? "ck-navi active" : "ck-navi"}
            >
              <n.icon size={19} />
              <span>{n.name}</span> <Beta />
            </Link>
          ))}
        </nav>
        <div className="ck-side-foot">
          <button className="ck-navi" onClick={sair}>
            <LogOut size={19} />
            <span>Sair</span>
          </button>
          <div className="ck-profile">
            <span className="ck-av">
              {nome
                .split(" ")
                .map((w) => w[0])
                .join("")
                .slice(0, 2)}
            </span>
            <div>
              <strong>{nome}</strong>
              <small>Motorista · {DRIVER.matricula}</small>
            </div>
          </div>
        </div>
      </aside>

      <div className="ck-main">
        <header className="ck-head">
          <Link to="/motorista" className="ck-brand ck-mobile">
            <Marca />
          </Link>
          <div className="ck-title">
            <h1>
              {scr.title}
              {BETA_VIEWS.has(view) && <Beta />}
            </h1>
            <small>{scr.sub}</small>
          </div>
          <div className="ck-actions">
            <button
              className="ck-hb"
              onClick={() => setChatOpen(true)}
              aria-label="Conversar com a Selma"
            >
              <MessageSquare size={18} />
            </button>
            <Link to="/motorista/qr" className="ck-hb ck-mobile" aria-label="Ler QR Code">
              <QrCode size={18} />
            </Link>
            <button className="ck-hb ck-mobile" onClick={sair} aria-label="Sair">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main className="ck-content">
          <div className="ck-mtitle">
            <h1>
              {scr.title}
              {BETA_VIEWS.has(view) && <Beta />}
            </h1>
            <small>{scr.sub}</small>
          </div>
          {scr.node}
          <footer className="ck-foot">
            SS Telemática · Dados de exemplo, sem conexão com a operação real.
          </footer>
        </main>
      </div>

      <nav className="ck-tabbar" aria-label="Navegação do aplicativo">
        {nav.map((n) => {
          const active = view === n.view;
          return n.icon ? (
            <Link
              key={n.path}
              to={n.path}
              activeOptions={{ exact: true }}
              aria-current={active ? "page" : undefined}
            >
              <n.icon size={22} />
              {n.short}
            </Link>
          ) : (
            <Link
              key={n.path}
              to={n.path}
              activeOptions={{ exact: true }}
              className="ck-tab-selma"
              aria-current={active ? "page" : undefined}
              aria-label="Selma, dicas de condução"
            >
              <img src={selma} alt="" />
              Selma
            </Link>
          );
        })}
      </nav>

      {chatOpen && <SelmaChat perfil="motorista" onClose={() => setChatOpen(false)} />}
      {toast && (
        <div className="ck-toast" role="status">
          <Check size={16} /> {toast}
        </div>
      )}
    </div>
  );
}

/** O serviço do dia: com rota, o cartão inteiro abre o mapa dela. */
function AbrirRota({
  rota,
  className,
  children,
}: {
  rota: string | undefined;
  className: string;
  children: ReactNode;
}) {
  return rota ? (
    <Link to="/motorista/rota" search={{ id: rota }} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}
const VerRota = () => (
  <span className="rt-abrir">
    <Navigation size={14} /> Abrir rota <Beta />
  </span>
);

/* ------------------------------------------------------------------ */
/* Início                                                              */
/* ------------------------------------------------------------------ */
function HomeScreen({
  batidas,
  checklist,
  vinculo,
}: {
  batidas: Batida[];
  checklist: ChecklistRegistro | null;
  vinculo: { veiculo: string; hora: string } | null;
}) {
  const hoje = escalaSemana().find((d) => d.hoje);
  const proxima = TIPOS_BATIDA[batidas.length];
  const principal = dicas()[0];
  return (
    <div className="ck-stack">
      <section className="ck-card ck-pad">
        <div className="ck-sec" style={{ marginTop: 0 }}>
          <span>
            SEU PONTO DE HOJE <Beta />
          </span>
          <Link to="/motorista/escala">folha de ponto</Link>
        </div>
        <div className="ck-today">
          <span className="ck-vi">
            <Clock size={19} />
          </span>
          <div>
            <strong>{proxima ? `Falta registrar: ${proxima}` : "Jornada completa"}</strong>
            <small>
              {batidas.length
                ? batidas.map((b) => `${b.tipo} ${b.hora}`).join(" · ")
                : "Nenhuma batida hoje"}
            </small>
          </div>
        </div>
        {proxima && (
          <Link to="/motorista/ponto" className="ck-btn" style={{ marginTop: 12, width: "100%" }}>
            <ScanFace size={17} /> Bater ponto
          </Link>
        )}
      </section>

      {hoje && (
        <section className="ck-card ck-pad">
          <div className="ck-sec" style={{ marginTop: 0 }}>
            <span>SUA ESCALA DE HOJE</span>
            <Link to="/motorista/escala">ver semana</Link>
          </div>
          <AbrirRota rota={hoje.rota} className="ck-today">
            <span className="ck-vi">
              <CalendarDays size={19} />
            </span>
            <div>
              <strong>{hoje.folga ? "Folga" : hoje.servico}</strong>
              <small>{hoje.folga ? "Aproveite o descanso" : `Turno ${hoje.turno}`}</small>
              {hoje.rota && <VerRota />}
            </div>
          </AbrirRota>
        </section>
      )}

      <div className="ck-tiles" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <Link to="/motorista/checklist" className="ck-tile">
          <small>
            <ClipboardCheck size={13} /> Checklist <Beta />
          </small>
          <b className={checklist ? "ck-good" : "ck-mid"} style={{ fontSize: 17 }}>
            {checklist ? "Feito" : "Pendente"}
          </b>
          <small>{checklist ? `às ${checklist.enviadoEm}` : "faça antes de sair"}</small>
        </Link>
        <Link to="/motorista/qr" className="ck-tile">
          <small>
            <Truck size={13} /> Veículo <Beta />
          </small>
          <b className={vinculo ? "ck-good" : ""} style={{ fontSize: 17 }}>
            {vinculo ? vinculo.veiculo : "Identificar"}
          </b>
          <small>{vinculo ? `vinculado às ${vinculo.hora}` : "ler QR Code"}</small>
        </Link>
      </div>

      <Link to="/motorista/conducao" className="ck-card ck-pad ck-mypos">
        <span className="ck-vi">
          <Trophy size={20} />
        </span>
        <div>
          <strong>
            Sua condução: nota <b className={scoreClass(CONDUCAO.nota)}>{CONDUCAO.nota}</b> ·{" "}
            {RANKING.posicao}º de {RANKING.total}
          </strong>
          <small>{PERIODO}</small>
        </div>
        <Evolucao largura={72} />
      </Link>

      {principal && (
        <Link to="/motorista/selma" className="ck-card ck-selma">
          <img src={selma} alt="" />
          <p>
            <strong>SELMA · DICA PARA HOJE</strong>
            <b>{principal.titulo}.</b> Foram {principal.valor} no período; a meta é até{" "}
            {principal.meta}.
          </p>
          <ChevronRight size={18} />
        </Link>
      )}

      <section className="ck-card ck-pad">
        <div className="ck-sec" style={{ marginTop: 0 }}>
          <span>SEU VEÍCULO</span>
        </div>
        <div className="ck-today">
          <span className="ck-vi">
            <Truck size={19} />
          </span>
          <div>
            <strong>{DRIVER.veiculo.modelo}</strong>
            <small>
              Placa {DRIVER.veiculo.placa} · {DRIVER.id}
            </small>
          </div>
          <span className="ck-pill">
            {!vinculo
              ? "Aguardando QR"
              : vinculo.veiculo === DRIVER.id
                ? "Vinculado"
                : `Você está no ${vinculo.veiculo}`}
          </span>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Checklist                                                           */
/* ------------------------------------------------------------------ */
function ChecklistScreen({
  registro,
  onSaved,
  setToast,
}: {
  registro: ChecklistRegistro | null;
  onSaved: () => void;
  setToast: (s: string) => void;
}) {
  const [resp, setResp] = useState<Record<string, "ok" | "nok">>({});
  const [obs, setObs] = useState<Record<string, string>>({});
  const [fotos, setFotos] = useState<string[]>([]);
  const [redo, setRedo] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const total = CHECKLIST.reduce((n, g) => n + g.itens.length, 0);
  const feitos = Object.keys(resp).length;
  const problemas = Object.values(resp).filter((v) => v === "nok").length;
  const semDescricao = Object.entries(resp).some(([id, v]) => v === "nok" && !obs[id]?.trim());
  const falta = [
    feitos < total && `responder ${total - feitos} ${total - feitos > 1 ? "itens" : "item"}`,
    semDescricao && "descrever o problema",
    !fotos.length && "tirar 1 foto",
  ].filter(Boolean);

  if (registro && !redo) {
    const probs = Object.values(registro.respostas).filter((v) => v === "nok").length;
    return (
      <div className="ck-stack">
        <section className="ck-card ck-pad ck-okbox">
          <span className="ck-vi ck-okvi">
            <Check size={22} />
          </span>
          <strong>Checklist concluído às {registro.enviadoEm}</strong>
          <small>
            {Object.keys(registro.respostas).length} itens verificados ·{" "}
            {probs > 0 ? `${probs} com problema` : "nenhum problema"} · {registro.fotos.length}{" "}
            foto(s)
          </small>
        </section>
        {registro.fotos.length > 0 && (
          <section className="ck-card ck-pad">
            <div className="ck-sec" style={{ marginTop: 0 }}>
              <span>FOTOS DO VEÍCULO</span>
            </div>
            <div className="ck-photos">
              {registro.fotos.map((f, i) => (
                <img key={i} src={f} alt={`Foto ${i + 1}`} className="ck-photo" />
              ))}
            </div>
          </section>
        )}
        <button className="ck-btn ghost" onClick={() => setRedo(true)}>
          Refazer checklist
        </button>
      </div>
    );
  }

  const addFotos = (files: FileList | null) => {
    if (!files) return;
    Array.from(files)
      .slice(0, 4 - fotos.length)
      .forEach((file) =>
        // Foto reduzida: a original não cabe no armazenamento do aparelho.
        createImageBitmap(file).then(
          (img) => setFotos((f) => [...f, snap(img, 900)].slice(0, 4)),
          () => setToast("Não foi possível usar esta foto. Tire outra."),
        ),
      );
  };

  const enviar = () => {
    const reg: ChecklistRegistro = {
      dia: todayKey(),
      enviadoEm: agora(),
      respostas: resp,
      obs,
      fotos,
    };
    saveJSON(`ss-drv-checklist:${todayKey()}`, reg);
    setRedo(false);
    setToast("Checklist salvo neste aparelho");
    onSaved();
  };

  return (
    <div className="ck-stack">
      <section className="ck-card ck-pad">
        <div className="ck-prog">
          <span>
            <span style={{ width: `${(feitos / total) * 100}%` }} />
          </span>
          <b className="ck-num">
            {feitos}/{total}
          </b>
        </div>
        <div className="ck-chips" style={{ marginTop: 10 }}>
          <button
            className="ck-chip"
            onClick={() => {
              const all: Record<string, "ok" | "nok"> = {};
              CHECKLIST.forEach((g) => g.itens.forEach((i) => (all[i.id] = "ok")));
              setResp(all);
            }}
          >
            <Check size={14} /> Marcar tudo OK
          </button>
          {problemas > 0 && (
            <span className="ck-chip" style={{ color: "var(--ck-critfg)" }}>
              <TriangleAlert size={14} /> {problemas} problema(s)
            </span>
          )}
        </div>
      </section>

      {CHECKLIST.map((g) => (
        <section key={g.nome} className="ck-card">
          <div className="ck-sec" style={{ margin: "12px 14px 2px" }}>
            <span>{g.nome.toUpperCase()}</span>
          </div>
          {g.itens.map((item) => {
            const v = resp[item.id];
            return (
              <div key={item.id} className="ck-ckitem">
                <div className="ck-ckrow">
                  <span>{item.label}</span>
                  <div className="ck-ckbtns">
                    <button
                      aria-pressed={v === "ok"}
                      className="ck-ckok"
                      onClick={() => setResp((r) => ({ ...r, [item.id]: "ok" }))}
                    >
                      <Check size={15} /> OK
                    </button>
                    <button
                      aria-pressed={v === "nok"}
                      className="ck-cknok"
                      onClick={() => setResp((r) => ({ ...r, [item.id]: "nok" }))}
                    >
                      <TriangleAlert size={14} /> Problema
                    </button>
                  </div>
                </div>
                {v === "nok" && (
                  <input
                    className="ck-ckobs"
                    placeholder="Descreva o problema…"
                    value={obs[item.id] ?? ""}
                    onChange={(e) => setObs((o) => ({ ...o, [item.id]: e.target.value }))}
                  />
                )}
              </div>
            );
          })}
        </section>
      ))}

      <section className="ck-card ck-pad">
        <div className="ck-sec" style={{ marginTop: 0 }}>
          <span>FOTO DO VEÍCULO *</span>
          <span>{fotos.length}/4</span>
        </div>
        <div className="ck-photos">
          {fotos.map((f, i) => (
            <span key={i} className="ck-photo-wrap">
              <img src={f} alt={`Foto ${i + 1}`} className="ck-photo" />
              <button
                onClick={() => setFotos((arr) => arr.filter((_, j) => j !== i))}
                aria-label="Remover foto"
              >
                <Trash2 size={13} />
              </button>
            </span>
          ))}
          {fotos.length < 4 && (
            <button className="ck-photo-add" onClick={() => fileRef.current?.click()}>
              <Camera size={20} />
              <small>Tirar foto</small>
            </button>
          )}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          capture="environment"
          multiple
          hidden
          onChange={(e) => {
            addFotos(e.target.files);
            e.target.value = "";
          }}
        />
        <small className="ck-note" style={{ marginTop: 8 }}>
          <ImagePlus size={13} /> Tire ao menos 1 foto geral do veículo antes de concluir.
        </small>
      </section>

      <button className="ck-btn" disabled={falta.length > 0} onClick={enviar}>
        <Check size={17} />
        {falta.length ? `Falta ${falta.join(" e ")}` : "Concluir checklist"}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ponto facial                                                        */
/* ------------------------------------------------------------------ */
function PontoScreen({
  batidas,
  onSaved,
  setToast,
}: {
  batidas: Batida[];
  onSaved: () => void;
  setToast: (s: string) => void;
}) {
  const [fase, setFase] = useState<"idle" | "cam" | "check" | "ok">("idle");
  const { videoRef, err, on } = useCamera("user", fase === "cam" || fase === "check");
  const [, setRelogio] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setRelogio((n) => n + 1), 10_000);
    return () => clearInterval(t);
  }, []);
  const completo = batidas.length >= TIPOS_BATIDA.length;
  const proxima = TIPOS_BATIDA[Math.min(batidas.length, TIPOS_BATIDA.length - 1)];

  const capturar = () => {
    if (!videoRef.current) return;
    const foto = snap(videoRef.current, 240);
    setFase("check");
    setTimeout(() => {
      const nova: Batida = { hora: agora(), tipo: proxima ?? "Entrada", foto };
      saveJSON(`ss-drv-ponto:${todayKey()}`, [...batidas, nova]);
      setFase("ok");
      setToast(`${nova.tipo} registrada às ${nova.hora}`);
      onSaved();
      setTimeout(() => setFase("idle"), 1600);
    }, 1800);
  };

  return (
    <div className="ck-stack">
      {fase === "idle" && (
        <section className="ck-card ck-pad ck-punch">
          <span className="ck-vi ck-punch-ic">
            <ScanFace size={26} />
          </span>
          <b className="ck-num">{agora()}</b>
          <small>
            {completo ? "Jornada de hoje completa. Boa viagem!" : `Próximo registro: ${proxima}`}
          </small>
          {!completo && (
            <button className="ck-btn" onClick={() => setFase("cam")}>
              <Camera size={17} /> Bater ponto
            </button>
          )}
        </section>
      )}

      {(fase === "cam" || fase === "check" || fase === "ok") && (
        <section className="ck-card ck-pad ck-camwrap">
          {err ? (
            <>
              <p className="ck-empty">{err}</p>
              <button className="ck-btn ghost sm" onClick={() => setFase("idle")}>
                Voltar
              </button>
            </>
          ) : (
            <>
              <div
                className={`ck-face ${fase === "check" ? "scan" : ""} ${fase === "ok" ? "done" : ""}`}
              >
                <video ref={videoRef} playsInline muted />
                {fase === "ok" && (
                  <span className="ck-face-ok">
                    <Check size={34} />
                  </span>
                )}
              </div>
              <small className="ck-cam-hint">
                {fase === "cam" && "Centralize o rosto no círculo e toque em registrar."}
                {fase === "check" && "Registrando…"}
                {fase === "ok" && "Registro salvo neste aparelho."}
              </small>
              {fase === "cam" && (
                <div className="ck-two">
                  <button className="ck-btn" disabled={!on} onClick={capturar}>
                    <ScanFace size={17} /> Registrar {proxima}
                  </button>
                  <button
                    className="ck-btn ghost sm"
                    onClick={() => setFase("idle")}
                    aria-label="Cancelar"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      <section className="ck-card">
        <div className="ck-sec" style={{ margin: "12px 14px 6px" }}>
          <span>BATIDAS DE HOJE</span>
          <Link to="/motorista/escala">folha de ponto</Link>
        </div>
        {batidas.length === 0 && <p className="ck-empty">Nenhuma batida registrada hoje.</p>}
        {batidas.map((b, i) => (
          <div key={i} className="ck-batida">
            {b.foto ? <img src={b.foto} alt="" /> : <span className="ck-av">{b.tipo[0]}</span>}
            <div>
              <strong>{b.tipo}</strong>
              <small>Registro com foto</small>
            </div>
            <b className="ck-num">{b.hora}</b>
          </div>
        ))}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Escala + folha de ponto                                             */
/* ------------------------------------------------------------------ */
function EscalaScreen({ batidasHoje }: { batidasHoje: Batida[] }) {
  const semana = escalaSemana();
  const folha = folhaDoMes();
  const mes = resumoMes();
  const hojeRot = `${new Date().toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })} · hoje`;
  return (
    <div className="ck-stack">
      <div className="ck-sec">
        <span>ESCALA DA SEMANA</span>
      </div>
      <section className="ck-week">
        {semana.map((d) => (
          <AbrirRota
            key={d.data}
            rota={d.rota}
            className={`ck-card ck-day ${d.hoje ? "hoje" : ""} ${d.folga ? "folga" : ""}`}
          >
            <small className="ck-day-l">
              {d.dia} <b className="ck-num">{d.data}</b>
            </small>
            <strong>{d.folga ? "Folga" : d.servico}</strong>
            {!d.folga && <small className="ck-num">{d.turno}</small>}
            {d.rota && <VerRota />}
          </AbrirRota>
        ))}
      </section>

      <div className="ck-sec">
        <span>
          RESUMO DO MÊS, ATÉ ONTEM <Beta />
        </span>
      </div>
      <div className="ck-tiles">
        <div className="ck-tile">
          <small>Trabalhadas</small>
          <b className="ck-num" style={{ fontSize: 21 }}>
            {duracao(mes.min)}
          </b>
          <small>de {duracao(mes.previsto)} previstas</small>
        </div>
        <div className="ck-tile">
          <small>Saldo</small>
          <b className={`ck-num ${mes.saldo < 0 ? "ck-bad" : "ck-good"}`} style={{ fontSize: 21 }}>
            {saldo(mes.saldo)}
          </b>
          <small>a mais ou a menos</small>
        </div>
        <div className="ck-tile">
          <small>Dias</small>
          <b className="ck-num" style={{ fontSize: 21 }}>
            {mes.dias}
          </b>
          <small>trabalhados</small>
        </div>
      </div>

      <div className="ck-sec">
        <span>
          FOLHA DE PONTO <Beta />
        </span>
      </div>
      <section className="ck-card ck-fp">
        <div className="ck-fp-row ck-fp-head">
          <span>Dia</span>
          <span>Batidas</span>
          <span>Horas</span>
          <span>Saldo</span>
        </div>
        <div className="ck-fp-row hoje">
          <span>{hojeRot}</span>
          <span className="ck-num">
            {batidasHoje.length ? batidasHoje.map((b) => b.hora).join(" · ") : "—"}
          </span>
          <span className="ck-num">em curso</span>
          <span>—</span>
        </div>
        {folha.map((l) => (
          <div key={l.data} className="ck-fp-row">
            <span>{l.data}</span>
            <span className="ck-num">{l.previsto ? l.batidas.join(" · ") : "Folga"}</span>
            <span className="ck-num">{l.previsto ? duracao(l.min) : "—"}</span>
            <span
              className={`ck-num ${!l.previsto ? "" : l.min < l.previsto ? "ck-bad" : "ck-good"}`}
            >
              {l.previsto ? saldo(l.min - l.previsto) : "—"}
            </span>
          </div>
        ))}
      </section>
      <small className="ck-note">
        <Clock size={13} /> Espelho de ponto demonstrativo. Confira sempre o documento oficial do
        RH.
      </small>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* QR Code                                                             */
/* ------------------------------------------------------------------ */
type Detector = { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> };

function QrScreen({
  vinculo,
  onSaved,
  setToast,
}: {
  vinculo: { veiculo: string; hora: string } | null;
  onSaved: () => void;
  setToast: (s: string) => void;
}) {
  const [lendo, setLendo] = useState(!vinculo);
  const [manual, setManual] = useState("");
  const [temDetector, setTemDetector] = useState(true);
  const { videoRef, err, on } = useCamera("environment", lendo);

  const registrar = (codigo: string) => {
    if (!/^[a-z0-9-]{4,12}$/i.test(codigo.trim())) {
      setToast("Este código não é de um veículo");
      return false;
    }
    const v = { veiculo: codigo.trim().toUpperCase(), hora: agora() };
    saveJSON(`ss-drv-veiculo:${todayKey()}`, v);
    setLendo(false);
    setToast(`Você está identificado no veículo ${v.veiculo}`);
    onSaved();
    return true;
  };

  useEffect(() => {
    if (!lendo || !on) return;
    const BD = (
      window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }
    ).BarcodeDetector;
    if (!BD) {
      setTemDetector(false);
      return;
    }
    const det = new BD({ formats: ["qr_code"] });
    const timer = setInterval(async () => {
      if (!videoRef.current) return;
      try {
        const codes = await det.detect(videoRef.current);
        if (codes[0] && registrar(codes[0].rawValue)) clearInterval(timer);
      } catch {
        /* quadro ainda não disponível */
      }
    }, 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lendo, on]);

  if (vinculo && !lendo) {
    return (
      <div className="ck-stack">
        <section className="ck-card ck-pad ck-okbox">
          <span className="ck-vi ck-okvi">
            <Check size={22} />
          </span>
          <strong>Você está no veículo {vinculo.veiculo}</strong>
          <small>Identificado às {vinculo.hora} · válido até o fim do dia</small>
        </section>
        {vinculo.veiculo === DRIVER.id && (
          <section className="ck-card ck-pad">
            <div className="ck-today">
              <span className="ck-vi">
                <Truck size={19} />
              </span>
              <div>
                <strong>{DRIVER.veiculo.modelo}</strong>
                <small>
                  Placa {DRIVER.veiculo.placa} · {DRIVER.id}
                </small>
              </div>
            </div>
          </section>
        )}
        <button className="ck-btn ghost" onClick={() => setLendo(true)}>
          <QrCode size={17} /> Ler outro QR Code
        </button>
      </div>
    );
  }

  return (
    <div className="ck-stack">
      <section className="ck-card ck-pad ck-camwrap">
        {err ? (
          <p className="ck-empty">{err}</p>
        ) : (
          <>
            <div className="ck-qr">
              <video ref={videoRef} playsInline muted />
              <span className="ck-qr-frame" />
            </div>
            <small className="ck-cam-hint">
              {temDetector
                ? "Aponte a câmera para o QR Code fixado no para-brisa."
                : "Este aparelho não lê o QR Code sozinho. Digite o código abaixo."}
            </small>
          </>
        )}
        <div className="ck-search" style={{ marginTop: 10 }}>
          <QrCode size={16} />
          <input
            placeholder="Ou digite o código do veículo (ex.: SS-1038)"
            value={manual}
            onChange={(e) => setManual(e.target.value)}
          />
        </div>
        <div className="ck-two" style={{ marginTop: 10 }}>
          <button className="ck-btn" disabled={!manual.trim()} onClick={() => registrar(manual)}>
            <Check size={17} /> Confirmar código
          </button>
          <button className="ck-btn ghost" onClick={() => registrar(DRIVER.id)}>
            Simular leitura
          </button>
        </div>
        {vinculo && (
          <button className="ck-btn ghost sm" onClick={() => setLendo(false)}>
            Cancelar
          </button>
        )}
      </section>
      <small className="ck-note">
        <QrCode size={13} /> A leitura identifica você no veículo até o fim do dia.
      </small>
    </div>
  );
}

/* Minha condução: nota do período, posição, faixas e evolução          */
/* ------------------------------------------------------------------ */
function Evolucao({ largura }: { largura: number }) {
  const e = CONDUCAO.evolucao;
  const min = Math.min(...e);
  const max = Math.max(...e);
  return (
    <svg
      viewBox="0 0 100 38"
      className="ck-spark"
      style={{ width: largura, flex: "none" }}
      role="img"
      aria-label={`Evolução da nota: ${e.join(", ")}`}
    >
      <polyline
        points={e
          .map(
            (v, i) =>
              `${((i * 100) / (e.length - 1)).toFixed(1)},${(35 - ((v - min) / (max - min || 1)) * 32).toFixed(1)}`,
          )
          .join(" ")}
        fill="none"
        stroke="var(--ck-cyan)"
        strokeWidth="2"
      />
    </svg>
  );
}

function ConducaoScreen() {
  const kpis: [string, string, string][] = [
    ["Consumo médio", CONDUCAO.kml.toLocaleString("pt-BR"), "km/L"],
    ["Distância", CONDUCAO.km.toLocaleString("pt-BR"), "km"],
    ["Horas dirigindo", String(CONDUCAO.horas), "h"],
  ];
  return (
    <div className="ck-stack">
      <section className="ck-card ck-pad ck-mypos">
        <b className={`ck-num ${scoreClass(CONDUCAO.nota)}`} style={{ fontSize: 46 }}>
          {CONDUCAO.nota}
        </b>
        <div>
          <strong>
            {RANKING.posicao}º de {RANKING.total} motoristas
          </strong>
          <small>Sua nota de condução no período</small>
        </div>
        <Evolucao largura={84} />
      </section>

      <section className="ck-card ck-kp" style={{ gridTemplateColumns: "repeat(3, auto)" }}>
        {kpis.map(([l, v, u]) => (
          <div key={l}>
            <small>{l}</small>
            <b className="ck-num">
              {v}
              <em>{u}</em>
            </b>
          </div>
        ))}
      </section>

      <div className="ck-sec">
        <span>FAIXAS DE ROTAÇÃO</span>
      </div>
      <section className="ck-card ck-pad">
        <div className="ck-bands">
          {CONDUCAO.faixas.map((f) => (
            <span key={f.nome} style={{ width: `${f.pct}%`, background: f.cor }} />
          ))}
        </div>
        <div className="ck-bands-l">
          {CONDUCAO.faixas.map((f) => (
            <span key={f.nome}>
              {f.nome} <b>{f.pct}%</b>
            </span>
          ))}
        </div>
      </section>

      <div className="ck-sec">
        <span>COMPARE SUA NOTA</span>
      </div>
      <section className="ck-card ck-bench">
        {(
          [
            ["Sua nota", CONDUCAO.nota, "var(--ck-cyan)"],
            ["Benchmark", RANKING.benchmark, "var(--ck-mut)"],
          ] as const
        ).map(([l, n, c]) => (
          <div key={l}>
            <span>{l}</span>
            <b className="ck-num">{n}</b>
            <div className="ck-bar">
              <span style={{ width: `${n}%`, background: c }} />
            </div>
          </div>
        ))}
      </section>
      {RANKING.total >= MIN_TOP3 && (
        <>
          <div className="ck-sec">
            <span>3 MAIORES NOTAS</span>
          </div>
          <div className="ck-top3">
            {RANKING.top3.map((n, i) => (
              <div key={i} className="ck-card">
                <small>{i + 1}º lugar</small>
                <b className="ck-num ck-good">{n}</b>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Meus eventos                                                        */
/* ------------------------------------------------------------------ */
const SEVERIDADE = { crit: "CRÍTICO", warn: "ATENÇÃO", info: "INFORMATIVO" };
const diaAtras = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
};

function EventosScreen() {
  const [tipo, setTipo] = useState<string | null>(null);
  const lista = EVENTOS.filter((e) => !tipo || e.tipo === tipo);
  return (
    <div className="ck-stack">
      <section className="ck-card ck-bench">
        {INDICADORES.map((i) => (
          <div key={i.id}>
            <span>
              {i.nome}
              <small className="ck-block" style={{ color: "var(--ck-mut)", fontWeight: 500 }}>
                meta: até {i.meta}
              </small>
            </span>
            <b className={`ck-num ${i.valor > i.meta ? "ck-bad" : "ck-good"}`}>{i.valor}</b>
          </div>
        ))}
      </section>
      <div className="ck-sec">
        <span>MAIS RECENTES</span>
      </div>
      <div
        className="ck-chips"
        role="group"
        aria-label="Tipo de evento"
        style={{ flexWrap: "wrap" }}
      >
        <button className="ck-chip" aria-pressed={!tipo} onClick={() => setTipo(null)}>
          Todos
        </button>
        {INDICADORES.map((i) => (
          <button
            key={i.id}
            className="ck-chip"
            aria-pressed={tipo === i.id}
            onClick={() => setTipo(i.id)}
          >
            {i.nome}
          </button>
        ))}
      </div>
      {lista.map((e) => (
        <article key={`${e.ha}-${e.hora}`} className={`ck-card ck-al ${e.sev}`}>
          <div className="ck-al-top">
            <span className="ck-sev">{SEVERIDADE[e.sev]}</span>
            <span className="ck-num">
              {diaAtras(e.ha)} · {e.hora}
            </span>
          </div>
          <strong>{e.titulo}</strong>
          <p style={{ marginBottom: 0 }}>{e.onde}</p>
        </article>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Selma: dicas pelo ponto mais fraco, conversa e última viagem         */
/* ------------------------------------------------------------------ */
function SelmaScreen({ onChat }: { onChat: () => void }) {
  const lista = dicas();
  return (
    <div className="ck-stack">
      <section className="ck-card ck-selma-hero">
        <img src={selma} alt="" />
        <div>
          <strong>SELMA</strong>
          <h2>
            {lista.length > 0
              ? "Veja onde você mais pode melhorar."
              : "Tudo dentro da meta. Continue assim!"}
          </h2>
        </div>
      </section>

      <button className="ck-btn" onClick={onChat}>
        <MessageSquare size={17} /> Conversar com a Selma <Beta />
      </button>

      <div className="ck-sec">
        <span>SUAS DICAS</span>
        <Link to="/motorista/eventos">ver eventos</Link>
      </div>
      <div className="ck-tasks">
        {lista.map((d) => (
          <article key={d.id} className="ck-card ck-task">
            <h3>{d.titulo}</h3>
            <p>{d.texto}</p>
            <div className="ck-impact">
              <small>{d.nome} no período</small>
              <b className="ck-num ck-bad">
                {d.valor} (meta: até {d.meta})
              </b>
            </div>
          </article>
        ))}
      </div>

      <div className="ck-sec">
        <span>
          ÚLTIMA VIAGEM <Beta />
        </span>
      </div>
      <section className="ck-card ck-pad">
        <div className="ck-row">
          <span>
            {VIAGEM.rota}
            <small className="ck-block" style={{ color: "var(--ck-mut)", fontWeight: 500 }}>
              {VIAGEM.quando} · {VIAGEM.km} km · {VIAGEM.duracao}
            </small>
          </span>
          <b className={`ck-num ${scoreClass(VIAGEM.nota)}`} style={{ fontSize: 34 }}>
            {VIAGEM.nota}
          </b>
        </div>
        <div className="ck-bands">
          <span style={{ width: `${VIAGEM.faixas.verde}%`, background: "var(--ck-green)" }} />
          <span style={{ width: `${VIAGEM.faixas.amarela}%`, background: "var(--ck-warn)" }} />
          <span style={{ width: `${VIAGEM.faixas.vermelha}%`, background: "var(--ck-crit)" }} />
        </div>
        <div className="ck-bands-l">
          <span>
            Verde <b>{VIAGEM.faixas.verde}%</b>
          </span>
          <span>
            Amarela <b>{VIAGEM.faixas.amarela}%</b>
          </span>
          <span>
            Vermelha <b>{VIAGEM.faixas.vermelha}%</b>
          </span>
        </div>
        <div className="ck-kp" style={{ padding: "12px 0 0" }}>
          <div>
            <small>Consumo da viagem</small>
            <b className="ck-num">
              {String(VIAGEM.kml).replace(".", ",")}
              <em>km/L</em>
            </b>
          </div>
          <div>
            <small>Meta da linha</small>
            <b className="ck-num">
              {String(VIAGEM.metaKml).replace(".", ",")}
              <em>km/L</em>
            </b>
          </div>
        </div>
      </section>

      <section className="ck-card">
        <div className="ck-sec" style={{ margin: "12px 14px 6px" }}>
          <span>EVENTOS DA VIAGEM</span>
        </div>
        {VIAGEM.eventos.map((e) => (
          <article
            key={e.t}
            className={`ck-al ${e.sev}`}
            style={{ borderBottom: "1px solid var(--ck-line)" }}
          >
            <div className="ck-al-top">
              <span className="ck-sev">
                {e.sev === "crit" ? "CRÍTICO" : e.sev === "warn" ? "ATENÇÃO" : "INFO"}
              </span>
              <span className="ck-num">{e.t}</span>
            </div>
            <strong>{e.tipo}</strong>
            <p style={{ marginBottom: 0 }}>{e.onde}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
