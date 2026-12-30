import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronRight, Search, UserRound } from "lucide-react";
import * as c from "@/lib/api/consultas";
import { data, dia, horas, n1, nomeVeiculo, simples, tom } from "@/lib/api/formato";
import type { JornadaItem } from "@/lib/api/schemas";
import { AO_VIVO, FECHAMENTO } from "@/lib/jornada-exemplo";
import { LOJA } from "@/lib/loja";
import { Beta } from "@/components/beta";
import { Panel, Portal } from "@/components/gestor-shell";
import { Estado, Num } from "@/components/partes";

/* Jornada, escala e ponto do gestor, a partir das telas de jornada do push-it-on-over.
 * Só leitura: montar a escala e justificar o dia continuam no sistema web.
 * Infração, situação e totais vêm prontos do core. */

const PASSO = 50;
const hm = (iso?: string | null) => iso?.slice(11, 16) || "—";
const tempo = (min?: number | null) => (min == null ? "—" : horas(min));

function Tag({ label, tone }: { label: string; tone: string }) {
  return (
    <span className="ck-tag" style={{ color: "var(--ck-fg)" }}>
      <i className="ck-d" style={{ background: tom(tone) }} /> {label}
    </span>
  );
}

function Kpis({ itens }: { itens: [string, string][] }) {
  return (
    <div className="ck-card ck-kp">
      {itens.map(([rotulo, v]) => (
        <div key={rotulo}>
          <small>{rotulo}</small>
          <Num v={v} />
        </div>
      ))}
    </div>
  );
}

/** Espelho de ponto de um motorista: um mês por vez, que é o limite da plataforma. */
export function Espelho({ g, id }: { g: string; id: number }) {
  const [mes, setMes] = useState(0);
  const ontem = dia(-1);
  const inicioAtual = `${ontem.slice(0, 7)}-01`;
  const [ano, m] = inicioAtual.split("-").map(Number) as [number, number];
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const [inicio, fim] = mes
    ? [iso(new Date(Date.UTC(ano, m - 2, 1))), iso(new Date(Date.UTC(ano, m - 1, 0)))]
    : [inicioAtual, ontem];
  const q = useQuery(c.espelho(g, id, inicio, fim));
  const s = q.data?.summary;
  const dias = q.data?.days.filter((d) => d.entry || d.status || d.justification) ?? [];
  return (
    <>
      <div className="ck-sec">
        <span>ESPELHO DE PONTO</span>
        <span>
          {data(inicio).slice(0, 5)} a {data(fim).slice(0, 5)}
        </span>
      </div>
      <div className="ck-chips" role="group" aria-label="Mês do espelho">
        {["Mês atual", "Mês anterior"].map((l, i) => (
          <button key={l} className="ck-chip" aria-pressed={mes === i} onClick={() => setMes(i)}>
            {l}
          </button>
        ))}
      </div>
      <Estado q={q}>
        {s && (
          <Kpis
            itens={[
              ["Dias trabalhados", n1(s.days_worked, 0)],
              ["Jornada", tempo(s.journey_minutes)],
              ["Horas extras", tempo(s.overtime_minutes)],
              ["Noturno", tempo(s.night_minutes)],
              ["Infrações", n1(s.infractions, 0)],
              ["Faltas", n1(s.absences, 0)],
            ]}
          />
        )}
        {dias.length === 0 ? (
          <p className="ck-empty">Nenhuma jornada identificada no período.</p>
        ) : (
          <div className="ck-card">
            {[...dias].reverse().map((d) => (
              <div key={d.date} className="ck-rank">
                <span>
                  <strong className="ck-num">
                    {data(d.date).slice(0, 5)} · {d.entry ? `${hm(d.entry)} a ${hm(d.exit)}` : "—"}
                  </strong>
                  <small>
                    {[
                      !!d.overtime_minutes && `extra ${tempo(d.overtime_minutes)}`,
                      d.justification?.reason_label,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  {d.status && <Tag {...d.status} />}
                </span>
                <b className="ck-num" style={{ marginLeft: "auto" }}>
                  {tempo(d.journey_minutes)}
                </b>
              </div>
            ))}
          </div>
        )}
      </Estado>
    </>
  );
}

/** Do início ao fim da jornada, com as pausas em claro. */
function Barra({ j }: { j: JornadaItem }) {
  const t = (iso: string) => Date.parse(`${iso.slice(0, 19)}Z`);
  const total = t(j.end) - t(j.start);
  if (!(total > 0)) return null;
  return (
    <div>
      <div className="jr-barra">
        {j.pauses.map((p) => (
          <i
            key={p.start}
            style={{
              left: `${((t(p.start) - t(j.start)) / total) * 100}%`,
              width: `${((t(p.end) - t(p.start)) / total) * 100}%`,
            }}
          />
        ))}
      </div>
      <div className="ck-row ck-num">
        <span>{hm(j.start)}</span>
        <span>{hm(j.end)}</span>
      </div>
    </div>
  );
}

function PainelJornada({
  g,
  d,
  j,
  fechar,
  abrirMotorista,
}: {
  g: string;
  d: string;
  j: JornadaItem;
  fechar: () => void;
  abrirMotorista: (id: number) => void;
}) {
  const [verEspelho, setVerEspelho] = useState(false);
  const id = j.driver.id;
  return (
    <Panel
      title={j.driver.name || "Motorista sem nome"}
      sub={`${data(d)} · ${j.source === "logbook" ? "diário de bordo" : "telemetria"}`}
      onClose={fechar}
    >
      <div className="ck-card ck-pad">
        <Barra j={j} />
        <p>{j.vehicles.map(nomeVeiculo).join(", ")}</p>
        <Tag {...j.status} />
      </div>
      <Kpis
        itens={[
          ["Jornada", tempo(j.journey_minutes)],
          ["Dirigindo", tempo(j.driving_minutes)],
          ["Horas extras", tempo(j.overtime_minutes)],
          ["Noturno", tempo(j.night_minutes)],
          ["Maior direção sem parar", tempo(j.longest_continuous_driving_minutes)],
          ["Descanso antes da jornada", tempo(j.interjourney_minutes)],
        ]}
      />
      {j.to_review && (
        <p className="ck-note">
          Jornada longa demais: pode ser que outra pessoa tenha dirigido com a identificação deste
          motorista. Confira antes de tratar como infração.
        </p>
      )}
      {j.infractions.length > 0 && (
        <div className="ck-card ck-pad gr-plano">
          {j.infractions.map((i) => (
            <p key={i.rule}>
              <b>{i.title}:</b> {i.detail}
            </p>
          ))}
        </div>
      )}
      <div className="ck-card ck-pad">
        <div className="ck-row">
          <span>Escala</span>
          <span>{[j.schedule?.label, j.schedule?.planned].filter(Boolean).join(" · ") || "—"}</span>
        </div>
        <div className="ck-row">
          <span>Pausas</span>
          <span className="ck-num">
            {j.pauses.length === 0
              ? "Nenhuma"
              : j.pauses.map((p) => `${hm(p.start)} (${p.minutes} min)`).join(", ")}
          </span>
        </div>
        {j.justification && (
          <div className="ck-row">
            <span>Justificativa</span>
            <span>
              {[j.justification.reason_label, j.justification.details].filter(Boolean).join(" · ")}
            </span>
          </div>
        )}
      </div>
      {id != null && (
        <>
          <button
            className="ck-btn ghost"
            onClick={() => {
              fechar();
              abrirMotorista(id);
            }}
          >
            <UserRound size={16} /> Ver dados do motorista
          </button>
          {verEspelho ? (
            <Espelho g={g} id={id} />
          ) : (
            <button className="ck-btn ghost" onClick={() => setVerEspelho(true)}>
              Ver espelho de ponto
            </button>
          )}
        </>
      )}
    </Panel>
  );
}

type Abrir = { abrirMotorista: (id: number) => void };

function DoDia({ g, d, abrirMotorista }: { g: string; d: string } & Abrir) {
  const q = useQuery(c.jornadas(g, d));
  const [filtro, setFiltro] = useState("");
  const [busca, setBusca] = useState("");
  const [ate, setAte] = useState(PASSO);
  const [aberta, setAberta] = useState<JornadaItem | null>(null);
  const r = q.data;
  const alvo = simples(busca.trim());
  const linhas = (r?.items ?? []).filter(
    (j) =>
      (!alvo || simples(`${j.driver.name ?? ""} ${j.vehicles.map(nomeVeiculo)}`).includes(alvo)) &&
      (!filtro ||
        (filtro === "conferir"
          ? j.to_review
          : !j.to_review && j.infractions.some((i) => i.rule === filtro))),
  );
  const filtros: [string, string, number | null | undefined][] = r
    ? [
        ["", "Todos", r.items.length],
        ...r.infraction_counts
          .filter((i) => i.count > 0)
          .map((i): [string, string, number] => [i.rule, i.label, i.count]),
        ["conferir", "A conferir", r.summary.to_review],
      ]
    : [];
  return (
    <Estado q={q}>
      {r && (
        <>
          <Kpis
            itens={[
              ["Motoristas com jornada", n1(r.summary.drivers_with_journey, 0)],
              ["Com infração", n1(r.summary.with_infraction, 0)],
              ["Horas extras", tempo(r.summary.overtime_minutes)],
              ["Viagens sem motorista", n1(r.summary.trips_without_driver, 0)],
            ]}
          />
          <div className="ck-chips" role="group" aria-label="Situação">
            {filtros.map(([k, l, n]) => (
              <button
                key={k}
                className="ck-chip"
                aria-pressed={filtro === k}
                onClick={() => {
                  setFiltro(k);
                  setAte(PASSO);
                }}
              >
                {l} ({n1(n, 0)})
              </button>
            ))}
          </div>
          <label className="ck-search">
            <Search size={17} />
            <input
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setAte(PASSO);
              }}
              placeholder="Procurar motorista ou veículo"
              aria-label="Procurar motorista ou veículo"
            />
          </label>
          <div className="ck-vlist">
            {linhas.slice(0, ate).map((j) => (
              <button key={j.journey_id} className="ck-v gr-lin" onClick={() => setAberta(j)}>
                <span className="ck-st" style={{ background: tom(j.status.tone) }} />
                <span className="ck-vt">
                  <strong>{j.driver.name || "Motorista sem nome"}</strong>
                  <small>
                    {hm(j.start)} a {hm(j.end)} · dirigindo {tempo(j.driving_minutes)}
                  </small>
                  <Tag {...j.status} />
                </span>
                <span className="ck-vs">
                  <b className="ck-num">{tempo(j.journey_minutes)}</b>
                </span>
                <ChevronRight size={16} color="var(--ck-mut)" />
              </button>
            ))}
          </div>
          {linhas.length === 0 && (
            <p className="ck-empty">
              {r.items.length === 0
                ? "Nenhuma jornada apurada neste dia."
                : "Ninguém com esse filtro."}
            </p>
          )}
          {linhas.length > ate && (
            <button className="ck-btn ghost" onClick={() => setAte(ate + PASSO)}>
              Mostrar mais
            </button>
          )}
          <p className="ck-note">
            {r.rules.operation_label}: {r.rules.text}
          </p>
          <p className="ck-note">{r.method_note}</p>
        </>
      )}
      <Portal>
        {aberta && (
          <PainelJornada
            g={g}
            d={d}
            j={aberta}
            fechar={() => setAberta(null)}
            abrirMotorista={abrirMotorista}
          />
        )}
      </Portal>
    </Estado>
  );
}

function Escala({ g, d, abrirMotorista }: { g: string; d: string } & Abrir) {
  const q = useQuery(c.escala(g, d));
  const r = q.data;
  return (
    <Estado q={q}>
      {r && (
        <>
          {r.summary.length > 0 && (
            <Kpis itens={r.summary.map((s): [string, string] => [s.label, n1(s.count, 0)])} />
          )}
          <div className="ck-vlist">
            {r.items.map((e) => (
              <button
                key={e.driver.id}
                className="ck-v gr-lin"
                onClick={() => abrirMotorista(e.driver.id)}
              >
                <span className="ck-st" style={{ background: tom(e.status.tone) }} />
                <span className="ck-vt">
                  <strong>{e.driver.name || `Motorista ${e.driver.id}`}</strong>
                  <small>
                    {[
                      `Planejado ${e.planned_start} a ${e.planned_end}`,
                      e.line && `linha ${e.line}`,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  <small>
                    {e.actual_start
                      ? `Realizado ${hm(e.actual_start)} a ${hm(e.actual_end)}`
                      : "Não dirigiu"}
                  </small>
                  <Tag
                    label={`${e.status.label}${e.justified ? ", justificado" : ""}`}
                    tone={e.status.tone}
                  />
                </span>
                <ChevronRight size={16} color="var(--ck-mut)" />
              </button>
            ))}
          </div>
          {r.items.length === 0 && (
            <p className="ck-empty">
              Ninguém escalado em {data(d)}. A escala é montada no sistema web e aparece aqui
              comparada com quem dirigiu.
            </p>
          )}
        </>
      )}
    </Estado>
  );
}

const Exemplo = () => (
  <p className="ck-note">
    <Beta /> Dados de exemplo, com nomes fictícios. A plataforma ainda não calcula isto.
  </p>
);

function AoVivo() {
  return (
    <>
      <Exemplo />
      <div className="ck-vlist">
        {AO_VIVO.map((m) => (
          <div key={m.nome} className="ck-v gr-lin">
            <span className="ck-st" style={{ background: tom(m.tone) }} />
            <span className="ck-vt">
              <strong>{m.nome}</strong>
              <small>
                {m.veiculo} · {m.agora}
              </small>
              <small>{[m.alerta, m.acao].filter(Boolean).join(". ")}</small>
              <Tag label={m.label} tone={m.tone} />
            </span>
            <span className="ck-vs">
              <b className="ck-num">{m.jornada}</b>
              <small>jornada</small>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function Fechamento() {
  return (
    <>
      <Exemplo />
      <div className="ck-vlist">
        {FECHAMENTO.map((m) => (
          <div key={m.nome} className="ck-v gr-lin">
            <span className="ck-st" style={{ background: tom(m.tone) }} />
            <span className="ck-vt">
              <strong>{m.nome}</strong>
              <small>
                {m.dias} dias · extra 50% {m.extra50} · extra 100% {m.extra100}
              </small>
              <small>{m.faltas === 1 ? "1 falta" : `${m.faltas} faltas`}</small>
              <Tag label={m.label} tone={m.tone} />
            </span>
            <span className="ck-vs">
              <b className="ck-num">{m.trabalhado}</b>
              <small>no mês</small>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

const ABAS = ["Jornada do dia", "Escala", ...(LOJA ? [] : ["Ao vivo", "Fechamento"])];

export function Jornada({ g, abrirMotorista }: { g: string } & Abrir) {
  const [aba, setAba] = useState("Jornada do dia");
  const [d, setD] = useState(dia(-1));
  const real = aba === "Jornada do dia" || aba === "Escala";
  return (
    <div className="ck-stack">
      <div className="ck-chips" role="group" aria-label="Jornada, escala e ponto">
        {ABAS.map((a) => (
          <button key={a} className="ck-chip" aria-pressed={aba === a} onClick={() => setAba(a)}>
            {a}
          </button>
        ))}
      </div>
      {real && (
        <label className="ck-search">
          <span>Dia</span>
          <input
            type="date"
            value={d}
            max={dia()}
            onChange={(e) => e.target.value && setD(e.target.value)}
          />
        </label>
      )}
      {aba === "Jornada do dia" && <DoDia key={d} g={g} d={d} abrirMotorista={abrirMotorista} />}
      {aba === "Escala" && <Escala g={g} d={d} abrirMotorista={abrirMotorista} />}
      {!LOJA && aba === "Ao vivo" && <AoVivo />}
      {!LOJA && aba === "Fechamento" && <Fechamento />}
    </div>
  );
}
