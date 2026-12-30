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
  CircleParking,
  Gauge,
  WifiOff,
  Wrench,
  ChevronLeft,
  ChevronRight,
  Mail,
  Map as MapIcon,
  MessageSquare,
  Search,
  TriangleAlert,
  Truck,
} from "lucide-react";
import selma from "@/assets/selma-portrait.png";
import type { User } from "@/lib/auth";
import * as c from "@/lib/api/consultas";
import { data, hora, n1, nomeVeiculo, tom } from "@/lib/api/formato";
import { sair } from "@/lib/api/sessao";
import type { Bands, FleetVehicle, Position, SafetyEvent, VehicleRef } from "@/lib/api/schemas";
import { LiveMap } from "@/components/live-map";
import { Ferramentas, Plano } from "@/components/ferramentas-real";
import { Espelho } from "@/components/jornada-real";
import { Abertura, Estado, Kpi, Mais, Num } from "@/components/partes";
import { SelmaReal } from "@/components/selma-real";
import { GestorShell, Panel, Portal, semi } from "@/components/gestor-shell";

/* App do gestor com os dados do ss-fleet-core. Aqui não entra número de exemplo:
 * o que a plataforma não mandou aparece como "—". Nota, faixa e situação vêm prontas do core. */

/* Estado do veículo no mapa: a mesma classificação do front web (features/positions/derive.ts). */
type Estado = "moving" | "idleOn" | "stopped" | "noSignal";
const ESTADO: Record<Estado, { l: string; c: string; t: string }> = {
  moving: { l: "Em movimento", c: "var(--st-mov)", t: "" },
  idleOn: { l: "Parado ligado", c: "var(--st-lig)", t: "L" },
  stopped: { l: "Desligado", c: "var(--st-des)", t: "P" },
  noSignal: { l: "Sem sinal", c: "var(--st-sem)", t: "–" },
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

/** Número de um cartão pequeno: "…" carregando, "—" sem dado ou com falha. */
const valor = (q: UseQueryResult<unknown>, v: string) => (q.isPending ? "…" : v);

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
          {[v.situation.label, [v.brand, v.model].filter(Boolean).join(" ")]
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
        <Abertura
          ola={
            <>
              {h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite"}, {user.name.split(" ")[0]}
              {user.clientName ? ` · ${user.clientName}` : ""}
            </>
          }
          itens={[
            { v: valor(frota, n1(f?.km_per_liter?.value, 2)), l: "km/L em 30 dias" },
            {
              v: valor(nota, n1(nota.data?.overall_score)),
              l: `nota da frota${nota.data ? ` em ${nota.data.period_days} dias` : ""}`,
            },
            {
              v: valor(faixas, n1(faixas.data?.bands.desirable_pct)),
              l: "% do tempo em faixa desejável",
            },
          ]}
        >
          <b>{valor(frota, n1(f?.on_route, 0))}</b> de {valor(frota, n1(f?.total, 0))} veículos em
          rota.
        </Abertura>
        <Estado q={frota}>
          <div className="kps">
            <Kpi
              icon={CircleParking}
              cor="navy"
              rotulo="Parados"
              valor={n1(f?.stopped, 0)}
              onClick={() => verFrota("stopped")}
            />
            <Kpi
              icon={Wrench}
              cor="gold"
              rotulo="Em manutenção"
              valor={n1(f?.maintenance, 0)}
              onClick={() => verFrota("maintenance")}
            />
            <Kpi
              icon={WifiOff}
              cor="coral"
              rotulo="Sem sinal"
              valor={n1(f?.no_signal, 0)}
              onClick={() => verFrota("no_signal")}
            />
            <Kpi
              icon={Gauge}
              cor="sky"
              rotulo="Excessos de velocidade hoje"
              valor={valor(ev, n1(ev.data?.overspeed, 0))}
              onClick={verAlertas}
            />
          </div>
        </Estado>
      </div>
      <div className="ck-col">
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
        <Link to="/conducao" className="ck-card ck-selma">
          <span className="ck-vi">
            <Gauge size={20} />
          </span>
          <span>
            <strong>Condução</strong>
            <p>Notas dos motoristas e faixas de condução.</p>
          </span>
          <ChevronRight size={18} />
        </Link>
        <Link to="/plano" className="ck-card ck-selma">
          <img src={selma} alt="" />
          <span>
            <strong>Selma</strong>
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
          <div className="ck-sheet-h">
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

function Dias({ dias, trocar }: { dias: number; trocar: (d: number) => void }) {
  return (
    <div className="ck-chips" role="group" aria-label="Período">
      {[7, 30, 90].map((d) => (
        <button key={d} className="ck-chip" aria-pressed={dias === d} onClick={() => trocar(d)}>
          {d} dias
        </button>
      ))}
    </div>
  );
}

function Conducao({ g, abrirMotorista }: { g: string; abrirMotorista: (id: number) => void }) {
  const [dias, setDias] = useState(30);
  const q = useInfiniteQuery(c.motoristas(g, dias));
  const faixas = useQuery(c.faixasFrota(g));
  const r = q.data?.pages[0]?.summary;
  return (
    <div className="ck-cols">
      <div className="ck-col">
        <Dias dias={dias} trocar={setDias} />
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
                <button
                  key={m.driver_id}
                  className="ck-rank"
                  onClick={() => abrirMotorista(m.driver_id)}
                >
                  <span className="ck-pos ck-num">{m.rank ?? "—"}</span>
                  <span>
                    <strong>{m.name || `Motorista ${m.driver_id}`}</strong>
                    {m.green_pct != null && <small>{n1(m.green_pct)}% na faixa verde</small>}
                  </span>
                  <b className="ck-score ck-num">{n1(m.score)}</b>
                </button>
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

const CNH: Record<string, [string, string]> = {
  expired: ["CNH vencida", "bad"],
  expiring: ["CNH vencendo", "warn"],
};

/** Ficha do motorista: cadastro, desempenho e o que aconteceu hoje. Cada bloco falha sozinho. */
function PainelMotorista({ g, id, fechar }: { g: string; id: number; fechar: () => void }) {
  const [dias, setDias] = useState(30);
  const [verEspelho, setVerEspelho] = useState(false);
  const ficha = useQuery(c.motorista(g, id));
  const q = useQuery(c.desempenhoMotorista(g, id, dias));
  const hoje = useQuery(c.eventosMotorista(g, id));
  const m = ficha.data;
  const d = q.data;
  const cnh = CNH[m?.cnh_status ?? ""];
  const cadastro: [string, string | null | undefined][] = m
    ? [
        ["Matrícula", m.matricula],
        ["Telefone", m.phone],
        ["Admissão", m.admission && data(m.admission)],
        [
          "CNH",
          [m.cnh_category, m.cnh_validate && `válida até ${data(m.cnh_validate)}`]
            .filter(Boolean)
            .join(" · "),
        ],
        [
          "Exame médico (ASO)",
          m.aso_validate &&
            `${m.aso_expired ? "vencido em" : "válido até"} ${data(m.aso_validate)}`,
        ],
      ]
    : [];
  return (
    <Panel
      title={m?.name?.trim() || "Motorista"}
      sub={[m?.function_name, m?.subgroup?.name ?? m?.subgroup_label].filter(Boolean).join(" · ")}
      onClose={fechar}
    >
      <Dias dias={dias} trocar={setDias} />
      <Estado q={q}>
        {d && (
          <>
            {d.score.value == null && (
              <p className="ck-note">Sem nota: nenhuma viagem identificada dele no período.</p>
            )}
            <div className="ck-tiles">
              <div className="ck-tile">
                <small>Nota</small>
                <b className="ck-num">{n1(d.score.value)}</b>
              </div>
              <div className="ck-tile">
                <small>Posição</small>
                <b className="ck-num">{d.score.rank == null ? "—" : `${n1(d.score.rank, 0)}º`}</b>
                {d.score.rank != null && <small>de {n1(d.score.ranking_total, 0)}</small>}
              </div>
              <div className="ck-tile">
                <small>km/L</small>
                <b className="ck-num">{n1(d.stats.km_per_liter, 2)}</b>
              </div>
            </div>
            <div className="ck-card ck-kp">
              <div>
                <small>Distância</small>
                <Num v={n1(d.stats.km, 0)} u="km" />
              </div>
              <div>
                <small>Tempo dirigindo</small>
                <Num v={n1(d.stats.hours, 0)} u="h" />
              </div>
              <div>
                <small>Freadas bruscas por hora</small>
                <Num v={n1(d.events_per_hour.harsh_braking, 2)} />
              </div>
              <div>
                <small>Acelerações bruscas por hora</small>
                <Num v={n1(d.events_per_hour.harsh_acceleration, 2)} />
              </div>
              <div>
                <small>Excessos de velocidade por hora</small>
                <Num v={n1(d.events_per_hour.overspeed, 2)} />
              </div>
              <div>
                <small>Uso de embreagem por hora</small>
                <Num v={n1(d.events_per_hour.clutch, 2)} />
              </div>
            </div>
            <Faixas b={d.bands} titulo="Faixas de condução" />
          </>
        )}
      </Estado>
      <div className="ck-sec">
        <span>EVENTOS DE HOJE</span>
        {hoje.data && <span>{n1(hoje.data.total, 0)}</span>}
      </div>
      <Estado q={hoje}>
        {hoje.data?.items.length === 0 ? (
          <p className="ck-empty">Nenhum evento hoje.</p>
        ) : (
          <div className="ck-card ck-pad">
            {hoje.data?.items.slice(0, 10).map((e) => (
              <div key={e.id} className="ck-tl">
                <time>{hora(e.occurred_at)}</time>
                <i />
                <span>
                  {e.title} · {nomeVeiculo(e.vehicle)}
                </span>
              </div>
            ))}
          </div>
        )}
      </Estado>
      <div className="ck-sec">
        <span>CADASTRO</span>
        {cnh && <span style={{ color: tom(cnh[1]) }}>{cnh[0]}</span>}
      </div>
      <Estado q={ficha}>
        <div className="ck-card ck-pad">
          {cadastro.map(([rotulo, v]) => (
            <div key={rotulo} className="ck-row">
              <span>{rotulo}</span>
              <span>{v || "—"}</span>
            </div>
          ))}
        </div>
      </Estado>
      {verEspelho ? (
        <Espelho g={g} id={id} />
      ) : (
        <button className="ck-btn ghost" onClick={() => setVerEspelho(true)}>
          Ver espelho de ponto
        </button>
      )}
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
  const [motorista, setMotorista] = useState<number | null>(null);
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
    Condução: {
      node: <Conducao g={g} abrirMotorista={setMotorista} />,
      title: "Condução",
      sub: "Até ontem",
      key: "driving",
    },
    "Plano de ação": {
      node: <Plano key={g} g={g} conversar={conversar} />,
      title: "Selma",
      sub: "Assistente de dados",
      key: "plan",
    },
    Mais: {
      node: (
        <Ferramentas
          key={g}
          {...tela}
          abrirMotorista={setMotorista}
          conversar={conversar}
          verAlertas={() => setAlertas("todos")}
        />
      ),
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
        {motorista !== null && (
          <PainelMotorista g={g} id={motorista} fechar={() => setMotorista(null)} />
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
