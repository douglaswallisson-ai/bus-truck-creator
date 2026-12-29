import { Link, useNavigate } from "@tanstack/react-router";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  Bus,
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  Map as MapIcon,
  MessageSquare,
  RefreshCw,
  Search,
  TriangleAlert,
  Truck,
} from "lucide-react";
import selma from "@/assets/selma-portrait.png";
import type { User } from "@/lib/auth";
import * as c from "@/lib/api/consultas";
import { sair } from "@/lib/api/sessao";
import type { Bands, FleetVehicle, Position, SafetyEvent, VehicleRef } from "@/lib/api/schemas";
import { Beta } from "@/components/beta";
import { LiveMap } from "@/components/live-map";
import { SelmaReal } from "@/components/selma-real";
import { GestorShell, Panel, Portal, semi, toolGroups } from "@/components/gestor-shell";

/* App do gestor com os dados do ss-fleet-core. Aqui não entra número de exemplo:
 * o que a plataforma não mandou aparece como "—". Nota, faixa e situação vêm prontas do core. */

const n1 = (v: number | null | undefined, casas = 1) =>
  v == null ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: casas });
const nomeVeiculo = (v: VehicleRef) =>
  [v.plate, v.description].filter(Boolean).join(" · ") || (v.id ? `Veículo ${v.id}` : "Veículo");
/** Hora do core (Brasília, sem fuso): "14:03", com o dia se não for de hoje. */
const hora = (iso?: string | null) =>
  !iso
    ? "—"
    : iso.slice(0, 10) === c.hoje()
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
const tom = (t: string) => TOM[t] ?? "var(--ck-mut)";

/* Estado do veículo no mapa: a mesma classificação do front web (features/positions/derive.ts). */
type Estado = "moving" | "idleOn" | "stopped" | "noSignal";
const ESTADO: Record<Estado, { l: string; c: string; t: string }> = {
  moving: { l: "Em movimento", c: "var(--ck-green)", t: "" },
  idleOn: { l: "Parado ligado", c: "var(--ck-maint)", t: "L" },
  stopped: { l: "Desligado", c: "var(--ck-cyan)", t: "P" },
  noSignal: { l: "Sem sinal", c: "var(--ck-mut)", t: "–" },
};
const estado = (p: Position): Estado =>
  p.sem_sinal
    ? "noSignal"
    : p.ignition === true
      ? (p.speed ?? 0) > 0
        ? "moving"
        : "idleOn"
      : "stopped";

const SITUACAO = [
  ["", "Todos"],
  ["on_route", "Em rota"],
  ["stopped", "Parados"],
  ["maintenance", "Manutenção"],
  ["no_signal", "Sem sinal"],
] as const;

/* O que passa de uma aba para outra. Guarda o cliente: de outro cliente, não vale. */
let passagem: { g: string; veiculo?: number; situacao?: string } | null = null;

/** Carregando e falha de cada bloco, sem derrubar o resto da tela. */
function Estado({ q, children }: { q: UseQueryResult<unknown>; children: ReactNode }) {
  if (q.data !== undefined)
    return (
      <>
        {q.isRefetchError && (
          <p className="ck-note" role="status">
            Sem atualizar agora. Mostrando os últimos dados recebidos.
          </p>
        )}
        {children}
      </>
    );
  if (q.isError)
    return (
      <div className="ck-empty" role="alert">
        <p>{q.error.message}</p>
        <button className="ck-chip" onClick={() => void q.refetch()}>
          <RefreshCw size={14} /> Tentar de novo
        </button>
      </div>
    );
  return (
    <p className="ck-empty" role="status">
      Carregando…
    </p>
  );
}
/** Número com unidade; sem dado, só o traço. */
function Num({ v, u }: { v: string; u?: string }) {
  return (
    <b className="ck-num">
      {v}
      {u && v !== "—" && v !== "…" && <em>{u}</em>}
    </b>
  );
}
/** Número de um cartão pequeno: "…" carregando, "—" sem dado ou com falha. */
const valor = (q: UseQueryResult<unknown>, v: string) => (q.isPending ? "…" : v);

function Mais({
  q,
}: {
  q: {
    hasNextPage: boolean;
    isFetchingNextPage: boolean;
    isFetchNextPageError: boolean;
    fetchNextPage: () => unknown;
  };
}) {
  return q.hasNextPage ? (
    <button
      className="ck-btn ghost"
      disabled={q.isFetchingNextPage}
      onClick={() => void q.fetchNextPage()}
    >
      {q.isFetchingNextPage
        ? "Carregando…"
        : q.isFetchNextPageError
          ? "Não carregou. Tentar de novo"
          : "Carregar mais"}
    </button>
  ) : null;
}

function Medidor({
  pct,
  valor,
  legenda,
}: {
  pct: number | null | undefined;
  valor: string;
  legenda: string;
}) {
  return (
    <div className="ck-gauge">
      <svg viewBox="0 0 300 165" aria-hidden="true">
        <path
          d={semi(150, 150, 112, 1)}
          fill="none"
          stroke="var(--ck-card2)"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {pct != null && pct > 0 && (
          <path
            d={semi(150, 150, 112, Math.min(pct, 100) / 100)}
            fill="none"
            stroke="var(--ck-green)"
            strokeWidth="16"
            strokeLinecap="round"
          />
        )}
      </svg>
      <div className="ck-gc">
        <b className="ck-num">{valor}</b>
        <small>{legenda}</small>
      </div>
    </div>
  );
}

function Faixas({ b, titulo }: { b: Bands; titulo: string }) {
  const itens = b.items.filter((i) => i.pct != null && i.pct > 0);
  return (
    <div className="ck-card ck-pad">
      <div className="ck-row">
        <span>{titulo}</span>
        <span className="ck-num">
          {b.desirable_pct == null ? "" : `${n1(b.desirable_pct)}% desejável`}
        </span>
      </div>
      {itens.length === 0 ? (
        <p className="ck-empty">Sem dado de condução no período.</p>
      ) : (
        <>
          <div className="ck-bands">
            {itens.map((i) => (
              <span key={i.id} style={{ flex: i.pct!, background: tom(i.tone) }} />
            ))}
          </div>
          <div className="gr-faixas">
            {itens.map((i) => (
              <span key={i.id}>
                <i className="ck-d" style={{ background: tom(i.tone) }} /> {i.label}{" "}
                <b>{n1(i.pct)}%</b>
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function Linha({ v, abrir }: { v: FleetVehicle; abrir: (id: number) => void }) {
  const id = v.vehicle.id;
  return (
    <button className="ck-v" disabled={id == null} onClick={() => id != null && abrir(id)}>
      <span className="ck-st" style={{ background: tom(v.situation.tone) }} />
      <span className="ck-vi">
        <Truck size={20} />
      </span>
      <span className="ck-vt">
        <strong>{nomeVeiculo(v.vehicle)}</strong>
        <small>
          {[[v.brand, v.model].filter(Boolean).join(" "), v.situation.label]
            .filter(Boolean)
            .join(" · ")}
        </small>
      </span>
      <span className="ck-vs">
        <b className="ck-num">{n1(v.km_per_liter)}</b>
        <small>km/L</small>
      </span>
    </button>
  );
}

type Tela = { g: string; abrir: (id: number) => void };

function Inicio({ g, abrir, user, verAlertas }: Tela & { user: User; verAlertas: () => void }) {
  const navigate = useNavigate();
  const frota = useQuery(c.resumoFrota(g));
  const nota = useQuery(c.notaFrota(g));
  const faixas = useQuery(c.faixasFrota(g));
  const ev = useQuery(c.resumoEventos(g));
  const rota = useInfiniteQuery(c.listaFrota(g, "on_route", ""));
  const f = frota.data;
  const h = new Date().getHours();
  const verFrota = (situacao: string) => {
    passagem = { g, situacao };
    void navigate({ to: "/frota" });
  };
  const emRota = rota.data?.pages[0]?.items.slice(0, 3) ?? [];
  return (
    <div className="ck-cols">
      <div className="ck-col">
        <div className="ck-greet">
          <span>
            {h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"},{" "}
            <b>{user.name.split(" ")[0]}</b> · {user.clientName}
          </span>
        </div>
        <Estado q={frota}>
          <Medidor
            pct={f && f.total > 0 && f.on_route != null ? (f.on_route / f.total) * 100 : null}
            valor={n1(f?.on_route, 0)}
            legenda={`de ${n1(f?.total, 0)} veículos em rota`}
          />
          <div className="ck-tiles">
            {(
              [
                ["stopped", "Parados", f?.stopped, "var(--ck-cyan)"],
                ["maintenance", "Manutenção", f?.maintenance, "var(--ck-maint)"],
                ["no_signal", "Sem sinal", f?.no_signal, "var(--ck-mut)"],
              ] as const
            ).map(([k, l, v, cor]) => (
              <button key={k} className="ck-tile" onClick={() => verFrota(k)}>
                <small>
                  <i className="ck-d" style={{ background: cor }} />
                  {l}
                </small>
                <b className="ck-num">{n1(v, 0)}</b>
              </button>
            ))}
          </div>
        </Estado>
        {ev.isError && !ev.data && (
          <p className="ck-note">Eventos de hoje não carregados: {ev.error.message}</p>
        )}
        {(ev.data?.critical ?? 0) > 0 && (
          <button className="ck-crit" onClick={verAlertas}>
            <span className="ck-crit-ic">
              <TriangleAlert size={18} />
            </span>
            <span>
              <strong>Eventos críticos hoje</strong>
              <small>Toque para ver</small>
            </span>
            <span className="ck-crit-sp ck-num">{n1(ev.data?.critical, 0)}</span>
          </button>
        )}
      </div>
      <div className="ck-col">
        <div className="ck-sec">
          <span>INDICADORES</span>
          <Link to="/conducao">Condução</Link>
        </div>
        <div className="ck-card ck-kp">
          <div>
            <small>Consumo médio, 30 dias</small>
            <Num v={valor(frota, n1(f?.km_per_liter?.value, 2))} u="km/L" />
          </div>
          <div>
            <small>Nota da frota{nota.data ? `, ${nota.data.period_days} dias` : ""}</small>
            <b className="ck-num">{valor(nota, n1(nota.data?.overall_score))}</b>
          </div>
          <div>
            <small>Tempo em faixa desejável</small>
            <Num v={valor(faixas, n1(faixas.data?.bands.desirable_pct))} u="%" />
          </div>
          <div>
            <small>Excessos de velocidade hoje</small>
            <b className="ck-num">{valor(ev, n1(ev.data?.overspeed, 0))}</b>
          </div>
        </div>
        <Link to="/plano" className="ck-card ck-selma">
          <img src={selma} alt="" />
          <span>
            <strong>SELMA</strong>
            <p>Pergunte sobre os dados da sua operação.</p>
          </span>
          <ChevronRight size={18} />
        </Link>
      </div>
      <div className="ck-col ck-span">
        <div className="ck-sec">
          <span>EM ROTA</span>
          <Link to="/frota">Ver frota</Link>
        </div>
        <Estado q={rota as UseQueryResult<unknown>}>
          <div className="ck-vlist">
            {emRota.map((v, i) => (
              <Linha key={v.vehicle.id ?? i} v={v} abrir={abrir} />
            ))}
            {emRota.length === 0 && <p className="ck-empty">Nenhum veículo em rota agora.</p>}
          </div>
        </Estado>
      </div>
    </div>
  );
}

function Mapa({ g, abrir }: Tela) {
  const pos = useQuery(c.posicoes(g));
  const [foco] = useState(() => (passagem?.g === g ? passagem.veiculo : undefined));
  const [sel, setSel] = useState<number | null>(foco ?? null);
  const [filtro, setFiltro] = useState<Estado | "">("");
  const [busca, setBusca] = useState("");
  const dia = useQuery(c.diaVeiculo(g, sel));
  useEffect(() => {
    passagem = null;
  }, []);
  const itens = pos.data?.items ?? [];
  const nome = (p: Position) => p.placa || p.descricao || `Veículo ${p.unit_id}`;
  const bate = (p: Position, t: string) =>
    `${p.placa ?? ""} ${p.descricao ?? ""}`.toLowerCase().includes(t.trim().toLowerCase());
  const visiveis = itens.filter((p) => (!filtro || estado(p) === filtro) && bate(p, busca));
  const p = itens.find((x) => x.unit_id === sel);
  // o core manda 0,0 quando o veículo não tem coordenada: conta na frota, mas não vai para o mapa
  const semLugar = (x: Position) => x.latitude === 0 && x.longitude === 0;
  if (pos.data === undefined || itens.length === 0)
    return (
      <Estado q={pos}>
        <p className="ck-empty">Nenhum veículo enviou posição nas últimas 24 horas.</p>
      </Estado>
    );
  return (
    <div className="ck-mapbox">
      <LiveMap
        pins={visiveis
          .filter((x) => !semLugar(x))
          .map((x) => {
            const e = estado(x);
            return {
              id: String(x.unit_id),
              name: nome(x),
              at: [x.latitude, x.longitude],
              color: ESTADO[e].c,
              text: e === "moving" ? String(Math.round(x.speed ?? 0)) : ESTADO[e].t,
              label: `${nome(x)}, ${ESTADO[e].l}`,
              ...(x.unit_id === sel && dia.data && dia.data.path.length > 1
                ? { trail: dia.data.path }
                : {}),
            };
          })}
        sel={sel === null ? "" : String(sel)}
        focus={foco !== undefined}
        onSelect={(id) => setSel(Number(id))}
      />
      <div className="ck-maptop">
        <label className="ck-search">
          <Search size={17} />
          <input
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              const achou = e.target.value.trim() && itens.find((x) => bate(x, e.target.value));
              if (achou) setSel(achou.unit_id);
            }}
            placeholder="Buscar placa ou veículo"
            aria-label="Buscar placa ou veículo"
          />
        </label>
        <div className="ck-chips">
          {(["", "moving", "idleOn", "stopped", "noSignal"] as const).map((k) => (
            <button
              key={k}
              className="ck-chip"
              aria-pressed={filtro === k}
              onClick={() => setFiltro(k)}
            >
              {k && <i className="ck-d" style={{ background: ESTADO[k].c }} />}
              {k ? ESTADO[k].l : "Todos"}
              <span className="ck-num">
                {k ? itens.filter((x) => estado(x) === k).length : itens.length}
              </span>
            </button>
          ))}
        </div>
        {pos.isError && (
          <p className="lm-aviso">Sem atualizar agora. Mostrando a última leitura.</p>
        )}
      </div>
      {p && (
        <section className="ck-sheet" aria-label="Veículo selecionado">
          <div className="ck-grab" />
          <div className="ck-sheet-top">
            <span className="ck-vi">
              {/nibus/i.test(p.categoria ?? "") ? <Bus size={20} /> : <Truck size={20} />}
            </span>
            <div>
              <strong>
                {nome(p)}
                <span className="ck-pill">
                  <i className="ck-d" style={{ background: ESTADO[estado(p)].c }} />
                  {ESTADO[estado(p)].l}
                </span>
              </strong>
              <small>
                {semLugar(p) ? "Sem posição no mapa" : p.address || "Endereço não informado"}
              </small>
            </div>
          </div>
          <div className="ck-minis" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            <div>
              <b className="ck-num">{n1(p.speed, 0)}</b>
              <small>km/h</small>
            </div>
            <div>
              <b className="ck-num">{valor(dia, n1(dia.data?.summary.distance_km))}</b>
              <small>km hoje</small>
            </div>
            <div>
              <b className="ck-num">{hora(p.local_time)}</b>
              <small>última leitura</small>
            </div>
          </div>
          <button className="ck-btn" onClick={() => abrir(p.unit_id)}>
            Abrir veículo <ChevronRight size={16} />
          </button>
        </section>
      )}
    </div>
  );
}

function Frota({ g, abrir }: Tela) {
  const [situacao, setSituacao] = useState(() =>
    passagem?.g === g ? (passagem.situacao ?? "") : "",
  );
  const [texto, setTexto] = useState("");
  const [busca, setBusca] = useState("");
  const q = useInfiniteQuery(c.listaFrota(g, situacao, busca));
  useEffect(() => {
    passagem = null;
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setBusca(texto.trim()), 400);
    return () => clearTimeout(t);
  }, [texto]);
  const itens = q.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div className="ck-stack">
      <label className="ck-search">
        <Search size={17} />
        <input
          value={texto}
          maxLength={100}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Placa, veículo ou modelo"
          aria-label="Placa, veículo ou modelo"
        />
      </label>
      <div className="ck-chips">
        {SITUACAO.map(([k, l]) => (
          <button
            key={k}
            className="ck-chip"
            aria-pressed={situacao === k}
            onClick={() => setSituacao(k)}
          >
            {l}
          </button>
        ))}
      </div>
      <Estado q={q as UseQueryResult<unknown>}>
        <small className="ck-note">
          {itens.length} de {n1(q.data?.pages[0]?.total, 0)} veículos
        </small>
        <div className="ck-vlist">
          {itens.map((v, i) => (
            <Linha key={v.vehicle.id ?? i} v={v} abrir={abrir} />
          ))}
          {itens.length === 0 && <p className="ck-empty">Nenhum veículo com esse filtro.</p>}
        </div>
        <Mais q={q} />
      </Estado>
    </div>
  );
}

function Conducao({ g }: { g: string }) {
  const [dias, setDias] = useState(30);
  const q = useInfiniteQuery(c.motoristas(g, dias));
  const faixas = useQuery(c.faixasFrota(g));
  const r = q.data?.pages[0]?.summary;
  return (
    <div className="ck-cols">
      <div className="ck-col">
        <div className="ck-chips" role="group" aria-label="Período">
          {[7, 30, 90].map((d) => (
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
        <Estado q={q as UseQueryResult<unknown>}>
          <Medidor
            pct={r?.average_score}
            valor={n1(r?.average_score)}
            legenda="nota média dos motoristas"
          />
          <div className="ck-card ck-kp">
            <div>
              <small>Motoristas com nota</small>
              <b className="ck-num">{n1(r?.drivers_scored, 0)}</b>
            </div>
            <div>
              <small>Distância</small>
              <Num v={n1(r?.total_km, 0)} u="km" />
            </div>
            <div>
              <small>Horas sem motorista identificado</small>
              <Num v={n1(r?.hours_without_driver_pct)} u="%" />
            </div>
          </div>
        </Estado>
        <Estado q={faixas}>
          {faixas.data && (
            <Faixas
              b={faixas.data.bands}
              titulo={`Faixas da frota, ${faixas.data.period_days} dias`}
            />
          )}
        </Estado>
      </div>
      <div className="ck-col">
        <div className="ck-sec">
          <span>MOTORISTAS</span>
          <span>nota</span>
        </div>
        <Estado q={q as UseQueryResult<unknown>}>
          <div className="ck-card">
            {q.data?.pages
              .flatMap((p) => p.items)
              .map((m) => (
                <div key={m.driver_id} className="ck-rank">
                  <span className="ck-pos ck-num">{m.rank ?? "—"}</span>
                  <span>
                    <strong>{m.name || `Motorista ${m.driver_id}`}</strong>
                    {m.green_pct != null && <small>{n1(m.green_pct)}% na faixa verde</small>}
                  </span>
                  <b className="ck-score ck-num">{n1(m.score)}</b>
                </div>
              ))}
            {q.data?.pages[0]?.items.length === 0 && (
              <p className="ck-empty">Nenhum motorista com viagem no período.</p>
            )}
          </div>
          <Mais q={q} />
        </Estado>
      </div>
    </div>
  );
}

function Plano({ conversar }: { conversar: () => void }) {
  return (
    <div className="ck-stack">
      <div className="ck-card ck-selma-hero">
        <img src={selma} alt="Selma" />
        <div>
          <strong>SELMA</strong>
          <h2>Pergunte sobre os dados da sua operação.</h2>
        </div>
      </div>
      <button className="ck-btn" onClick={conversar}>
        <MessageSquare size={17} /> Conversar com a Selma
      </button>
      <p className="ck-note">
        <Beta /> O plano de ação com economia prevista ainda não existe na plataforma. Quando
        existir, aparece aqui.
      </p>
    </div>
  );
}

function Ferramentas({ conversar }: { conversar: () => void }) {
  const [grupo, setGrupo] = useState<string | null>(null);
  const [item, setItem] = useState<string | null>(null);
  const sel = toolGroups.find((x) => x.name === grupo);
  if (!sel)
    return (
      <div className="ck-apps">
        <button className="ck-app" onClick={conversar}>
          <span className="ck-vi">
            <MessageSquare size={20} />
          </span>
          <strong>Chat com a Selma</strong>
        </button>
        <Link to="/conducao" className="ck-app">
          <span className="ck-vi">
            <Truck size={20} />
          </span>
          <strong>Condução</strong>
        </Link>
        {toolGroups.map((x) => (
          <button key={x.name} className="ck-app" onClick={() => setGrupo(x.name)}>
            <span className="ck-vi">
              <x.icon size={20} />
            </span>
            <strong>{x.name}</strong>
            <Beta />
          </button>
        ))}
      </div>
    );
  return (
    <div className="ck-stack">
      <div>
        <button className="ck-chip" onClick={() => (item ? setItem(null) : setGrupo(null))}>
          <ChevronLeft size={14} /> {item ? sel.name : "Todas as ferramentas"}
        </button>
      </div>
      {item ? (
        <div className="ck-card ck-pad">
          <h2>
            {item} <Beta />
          </h2>
          <p className="ck-empty">Esta ferramenta ainda não está ligada no app.</p>
        </div>
      ) : (
        <div className="ck-apps">
          {sel.items.map((i) => (
            <button key={i} className="ck-app" onClick={() => setItem(i)}>
              <span className="ck-vi">
                <sel.icon size={20} />
              </span>
              <strong>{i}</strong>
              <Beta />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function PainelVeiculo({
  g,
  id,
  fechar,
  mapa,
}: {
  g: string;
  id: number;
  fechar: () => void;
  mapa: () => void;
}) {
  const q = useQuery(c.desempenhoVeiculo(g, id));
  const dia = useQuery(c.diaVeiculo(g, id));
  const v = q.data;
  const agora = dia.data?.current;
  return (
    <Panel
      title={v ? nomeVeiculo(v.vehicle) : "Veículo"}
      sub={[v?.brand, v?.model, v?.year].filter(Boolean).join(" ")}
      onClose={fechar}
    >
      <Estado q={dia}>
        <div className="ck-card ck-pad">
          <div className="ck-row">
            <span>{agora ? agora.state_label : "Sem posição hoje"}</span>
            <span className="ck-num">{agora ? hora(agora.at) : ""}</span>
          </div>
          {agora?.address && <p>{agora.address}</p>}
        </div>
        <div className="ck-tiles">
          <div className="ck-tile">
            <small>Velocidade</small>
            <b className="ck-num">{n1(agora?.speed_kmh, 0)}</b>
          </div>
          <div className="ck-tile">
            <small>km hoje</small>
            <b className="ck-num">{n1(dia.data?.summary.distance_km)}</b>
          </div>
          <div className="ck-tile">
            <small>Máxima hoje</small>
            <b className="ck-num">{n1(dia.data?.summary.max_speed_kmh, 0)}</b>
          </div>
        </div>
      </Estado>
      <Estado q={q}>
        {v && (
          <>
            <div className="ck-sec">
              <span>ÚLTIMOS 30 DIAS</span>
            </div>
            <div className="ck-tiles">
              <div className="ck-tile">
                <small>Nota</small>
                <b className="ck-num">{n1(v.score.value)}</b>
              </div>
              <div className="ck-tile">
                <small>km/L</small>
                <b className="ck-num">{n1(v.stats.km_per_liter, 2)}</b>
              </div>
              <div className="ck-tile">
                <small>km rodados</small>
                <b className="ck-num">{n1(v.stats.km, 0)}</b>
              </div>
            </div>
            <Faixas b={v.bands} titulo="Faixas de condução" />
          </>
        )}
      </Estado>
      {dia.data && dia.data.events.length > 0 && (
        <div className="ck-card ck-pad">
          <div className="ck-sec" style={{ margin: "0 0 12px" }}>
            <span>LINHA DO TEMPO DE HOJE</span>
          </div>
          {[...dia.data.events]
            .reverse()
            .slice(0, 12)
            .map((e) => (
              <div key={e.id} className="ck-tl">
                <time>{hora(e.at)}</time>
                <i />
                <span>
                  {e.label}
                  {e.address ? ` · ${e.address}` : ""}
                </span>
              </div>
            ))}
        </div>
      )}
      <button className="ck-btn ghost" onClick={mapa}>
        <MapIcon size={16} /> Ver no mapa
      </button>
    </Panel>
  );
}

function PainelAlertas({
  criticos,
  g,
  fechar,
  abrir,
  avisar,
}: {
  g: string;
  criticos: boolean;
  fechar: () => void;
  abrir: (id: number) => void;
  avisar: (t: string) => void;
}) {
  const qc = useQueryClient();
  const [so, setSo] = useState(criticos);
  const q = useInfiniteQuery(c.eventos(g, so ? "critical" : ""));
  const [confirmar, setConfirmar] = useState<string | null>(null);
  const recarregar = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["eventos", g] }),
      qc.invalidateQueries({ queryKey: ["eventos-resumo", g] }),
    ]);
  const visto = useMutation({
    mutationFn: (id: string) => c.marcarVisto(g, id),
    onSuccess: async () => {
      avisar("Alerta marcado como visto");
      await recarregar();
    },
    onError: (e) => avisar(e.message),
  });
  const email = useMutation({
    mutationFn: (id: string) => c.avisarMotorista(g, id),
    onSuccess: async (r) => {
      avisar(r.message);
      await recarregar();
    },
    onError: (e) => avisar(e.message),
    onSettled: () => setConfirmar(null),
  });
  const todos = q.data?.pages.flatMap((p) => p.items) ?? [];
  const abertos = todos.filter((e) => !e.seen);
  const vistos = todos.filter((e) => e.seen);
  const nota = q.data?.pages[0]?.driving_delay_note;
  const cls = (e: SafetyEvent) =>
    e.severity.code === "critical" ? "crit" : e.severity.code === "low" ? "info" : "warn";
  return (
    <Panel
      title="Alertas"
      sub={q.data ? `Hoje · ${todos.length} de ${q.data.pages[0]?.total ?? 0} eventos` : "Hoje"}
      onClose={fechar}
    >
      <div className="ck-chips">
        <button className="ck-chip" aria-pressed={!so} onClick={() => setSo(false)}>
          Todos
        </button>
        <button className="ck-chip" aria-pressed={so} onClick={() => setSo(true)}>
          Críticos
        </button>
      </div>
      <p className="ck-note">Ao marcar como visto, vale para todos os usuários deste cliente.</p>
      {nota && <p className="ck-note">{nota}</p>}
      <Estado q={q as UseQueryResult<unknown>}>
        {abertos.length === 0 && <p className="ck-empty">Nenhum alerta em aberto nesta lista.</p>}
        {abertos.map((e) => (
          <article key={e.id} className={`ck-card ck-al ${cls(e)}`}>
            <div className="ck-al-top">
              <span className="ck-sev">{e.severity.label.toUpperCase()}</span>
              <span>
                {nomeVeiculo(e.vehicle)} · {hora(e.occurred_at)}
              </span>
            </div>
            <strong>{e.title}</strong>
            <p>
              {[e.speed_kmh != null && `${n1(e.speed_kmh, 0)} km/h`, e.address]
                .filter(Boolean)
                .join(" · ")}
              {(e.speed_kmh != null || e.address) && <br />}
              Motorista: {e.driver?.name ?? "não identificado"}
            </p>
            <div className="ck-two">
              <button
                className="ck-btn sm"
                disabled={visto.isPending}
                onClick={() => visto.mutate(e.id)}
              >
                <Check size={14} /> Marcar visto
              </button>
              <button
                className="ck-btn sm ghost"
                disabled={e.vehicle.id == null}
                onClick={() => e.vehicle.id != null && abrir(e.vehicle.id)}
              >
                Ver veículo
              </button>
            </div>
            {e.driver && confirmar === e.id ? (
              /* Cancelar fica onde estava "Avisar": toque duplo não envia */
              <div style={{ display: "grid", gap: 8, marginTop: 8 }}>
                <button className="ck-btn sm ghost" onClick={() => setConfirmar(null)}>
                  Cancelar
                </button>
                <button
                  className="ck-btn sm"
                  disabled={email.isPending}
                  onClick={() => email.mutate(e.id)}
                >
                  <Mail size={14} /> Enviar e-mail a {e.driver.name}
                </button>
              </div>
            ) : (
              e.driver && (
                <button
                  className="ck-btn sm ghost"
                  style={{ width: "100%", marginTop: 8 }}
                  disabled={e.notified_at != null}
                  onClick={() => setConfirmar(e.id)}
                >
                  <Mail size={14} />{" "}
                  {e.notified_at
                    ? `Motorista avisado, ${hora(e.notified_at)}`
                    : "Avisar motorista por e-mail"}
                </button>
              )
            )}
          </article>
        ))}
        {vistos.length > 0 && (
          <div className="ck-sec">
            <span>VISTOS HOJE</span>
          </div>
        )}
        {vistos.map((e) => (
          <article key={e.id} className="ck-card ck-al done">
            <div className="ck-al-top">
              <span className="ck-sev">VISTO</span>
              <span>
                {nomeVeiculo(e.vehicle)} · {hora(e.occurred_at)}
              </span>
            </div>
            <strong>{e.title}</strong>
          </article>
        ))}
        <Mais q={q} />
      </Estado>
    </Panel>
  );
}

export function GestorReal({ view, user }: { view: string; user: User }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const g = user.client!;
  const [veiculo, setVeiculo] = useState<number | null>(null);
  const [alertas, setAlertas] = useState<"todos" | "criticos" | null>(null);
  const [mapaN, setMapaN] = useState(0);
  const [chat, setChat] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const criticos = useQuery(c.resumoEventos(g)).data?.critical ?? 0;
  const lista = useInfiniteQuery({ ...c.eventos(g, "critical"), enabled: criticos > 0 });
  const aberto = lista.data?.pages.some((p) => p.items.some((e) => !e.seen)) ?? false;
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const conversar = () => setChat(true);
  const tela = { g, abrir: setVeiculo };
  const TELAS: Record<string, { node: ReactNode; title: string; sub: string; key: string }> = {
    "Visão geral": {
      node: <Inicio {...tela} user={user} verAlertas={() => setAlertas("criticos")} />,
      title: "Visão geral",
      sub: "Inteligência que move sua frota",
      key: "home",
    },
    "Mapa ao vivo": {
      node: <Mapa key={`${g}-${mapaN}`} {...tela} />,
      title: "Mapa ao vivo",
      sub: "Atualiza a cada 30 segundos",
      key: "map",
    },
    "Minha frota": {
      node: <Frota key={g} {...tela} />,
      title: "Frota",
      sub: "Consumo dos últimos 30 dias",
      key: "fleet",
    },
    Condução: { node: <Conducao g={g} />, title: "Condução", sub: "Até ontem", key: "driving" },
    "Plano de ação": {
      node: <Plano conversar={conversar} />,
      title: "Selma",
      sub: "Assistente de dados",
      key: "plan",
    },
    Mais: {
      node: <Ferramentas conversar={conversar} />,
      title: "Mais",
      sub: "Ferramentas da plataforma SS",
      key: "tools",
    },
  };
  const t = TELAS[view] ?? TELAS["Visão geral"]!;
  return (
    <GestorShell
      view={view}
      title={t.title}
      sub={t.sub}
      viewKey={t.key}
      userName={user.name}
      userSub={user.clientName ?? ""}
      clientName={user.clientName ?? "Cliente"}
      trocarCliente={user.ss === true}
      temAlerta={aberto}
      onAlertas={() => setAlertas("todos")}
      onSair={() => {
        sair();
        passagem = null;
        qc.clear();
        void navigate({ to: "/login" });
      }}
    >
      {t.node}
      <Portal>
        {veiculo !== null && (
          <PainelVeiculo
            g={g}
            id={veiculo}
            fechar={() => setVeiculo(null)}
            mapa={() => {
              passagem = { g, veiculo };
              setMapaN((n) => n + 1);
              setVeiculo(null);
              void navigate({ to: "/mapa" });
            }}
          />
        )}
        {alertas && (
          <PainelAlertas
            g={g}
            criticos={alertas === "criticos"}
            fechar={() => setAlertas(null)}
            avisar={setToast}
            abrir={(id) => {
              setAlertas(null);
              setVeiculo(id);
            }}
          />
        )}
        {chat && <SelmaReal g={g} nome={user.name} fechar={() => setChat(false)} />}
        {toast && (
          <div className="ck-toast" role="status">
            {toast}
          </div>
        )}
      </Portal>
    </GestorShell>
  );
}
