import { Link } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, ChevronRight, MessageSquare, Search, Truck } from "lucide-react";
import selma from "@/assets/selma-portrait.png";
import * as c from "@/lib/api/consultas";
import {
  FERRAMENTAS_API,
  type Etiqueta,
  type Ferramenta,
  type Kpi,
  type Linha,
} from "@/lib/api/ferramentas";
import { n1, simples, tom } from "@/lib/api/formato";
import { Beta } from "@/components/beta";
import { LOJA } from "@/lib/loja";
import { toolGroups } from "@/components/gestor-shell";
import { Estado, Mais, Num } from "@/components/partes";
import { Jornada } from "@/components/jornada-real";
import { Relatorios } from "@/components/relatorios-real";

/* Ferramentas do "Mais": uma tela só, desenhada pela definição de cada uma. */

const PASSO = 50;

function Kpis({ itens }: { itens: Kpi[] }) {
  return itens.length === 0 ? null : (
    <div className="ck-card ck-kp">
      {itens.map(([rotulo, v, u]) => (
        <div key={rotulo}>
          <small>{rotulo}</small>
          <Num v={v} {...(u ? { u } : {})} />
        </div>
      ))}
    </div>
  );
}

function Tag({ t }: { t: Etiqueta }) {
  return (
    <span className="ck-tag" style={{ color: "var(--ck-fg)" }}>
      <i className="ck-d" style={{ background: tom(t.tone) }} /> {t.label}
    </span>
  );
}

type Abrir = { abrir: (id: number) => void; abrirMotorista: (id: number) => void };

function Item({ l, abrir, abrirMotorista }: { l: Linha } & Abrir) {
  const corpo = (
    <>
      <span className="ck-st" style={{ background: l.tag ? tom(l.tag.tone) : "var(--ck-line)" }} />
      <span className="ck-vt">
        <strong>{l.t}</strong>
        {l.s && <small>{l.s}</small>}
        {l.tag && <Tag t={l.tag} />}
      </span>
      {l.v !== undefined && (
        <span className="ck-vs">
          <b className="ck-num">{l.v}</b>
          {l.u && l.v !== "—" && <small>{l.u}</small>}
        </span>
      )}
    </>
  );
  const { veiculo, motorista } = l;
  const tocar =
    veiculo != null
      ? () => abrir(veiculo)
      : motorista != null
        ? () => abrirMotorista(motorista)
        : null;
  return tocar ? (
    <button className="ck-v gr-lin" onClick={tocar}>
      {corpo}
      <ChevronRight size={16} color="var(--ck-mut)" />
    </button>
  ) : (
    <div className="ck-v gr-lin">{corpo}</div>
  );
}

function TelaFerramenta({
  g,
  nome,
  titulo,
  f,
  ...aoTocar
}: {
  g: string;
  nome: string;
  titulo: string;
  f: Ferramenta;
} & Abrir) {
  const [busca, setBusca] = useState("");
  const [ate, setAte] = useState(PASSO);
  const [unidade, setUnidade] = useState<number | null>(null);
  const q = useInfiniteQuery(c.ferramenta(g, nome, f, unidade));
  const resumo = useQuery(c.resumoFerramenta(g, nome, f));
  const primeira = q.data?.pages[0];
  const todas = q.data?.pages.flatMap((p) => p.linhas) ?? [];
  const alvo = simples(busca.trim());
  const achadas = alvo
    ? todas.filter((l) => simples(`${l.t} ${l.s ?? ""} ${l.tag ? l.tag.label : ""}`).includes(alvo))
    : todas;
  const visiveis = f.inteira ? achadas.slice(0, ate) : achadas;
  const total = primeira?.total;
  return (
    <div className="ck-stack">
      <div className="ck-sec">
        <span>{titulo.toUpperCase()}</span>
        {f.sub && <span>{f.sub}</span>}
      </div>
      {f.resumo && (
        <Estado q={resumo}>
          <Kpis itens={resumo.data ?? []} />
        </Estado>
      )}
      <Estado q={q as UseQueryResult<unknown>}>
        {primeira?.unidades && primeira.unidades.opcoes.length > 0 && (
          <div className="ck-chips" role="group" aria-label="Unidade">
            {primeira.unidades.opcoes.map((u) => (
              <button
                key={u.id}
                className="ck-chip"
                aria-pressed={u.id === primeira.unidades?.atual}
                onClick={() => setUnidade(u.id)}
              >
                {u.name}
              </button>
            ))}
          </div>
        )}
        {primeira?.kpis && <Kpis itens={primeira.kpis} />}
        {primeira?.nota && <p className="ck-note">{primeira.nota}</p>}
        {f.inteira && todas.length > 10 && (
          <label className="ck-search">
            <Search size={17} />
            <input
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setAte(PASSO);
              }}
              placeholder="Procurar na lista"
              aria-label="Procurar na lista"
            />
          </label>
        )}
        {todas.length > 0 && (
          <small className="ck-note">
            {f.inteira || total == null
              ? `Mostrando ${n1(visiveis.length, 0)}${f.inteira ? ` de ${n1(achadas.length, 0)}` : ""}`
              : `${n1(todas.length, 0)} de ${n1(total, 0)}`}
          </small>
        )}
        <div className="ck-vlist">
          {visiveis.map((l, i) => (
            <Item key={`${l.id}-${i}`} l={l} {...aoTocar} />
          ))}
        </div>
        {visiveis.length === 0 && (
          <p className="ck-empty">{alvo ? "Nada encontrado com esse texto." : f.vazio}</p>
        )}
        {f.inteira && achadas.length > ate && (
          <button className="ck-btn ghost" onClick={() => setAte(ate + PASSO)}>
            Mostrar mais
          </button>
        )}
        <Mais q={q} />
      </Estado>
    </div>
  );
}

/** Itens do menu que já são uma aba ou um painel do app. */
const ABAS = {
  "Frota/Veículos": "/frota",
  "Frota/Tracking": "/mapa",
  "Frota/Desempenho": "/conducao",
  "IA Ops Advisor/Diagnóstico estratégico": "/plano",
  "IA Ops Advisor/Plano de ação": "/plano",
} as const;
const JORNADA = "Pessoas/Jornada, escala e ponto";
const PAINEIS = ["Segurança/Eventos", "Suporte/Selma"];
const SLUG: Record<string, string> = {
  "Frota/Veículos": "frota.veiculos",
  "Frota/Tracking": "frota.tracking",
  "Frota/Desempenho": "frota.desempenho",
  "IA Ops Advisor/Diagnóstico estratégico": "ia-ops-advisor",
  "IA Ops Advisor/Plano de ação": "ia-ops-advisor",
  "Segurança/Eventos": "seguranca.eventos",
  [JORNADA]: "pessoas.jornada-escala-ponto",
};

export function Ferramentas({
  g,
  abrir,
  abrirMotorista,
  conversar,
  verAlertas,
}: {
  g: string;
  conversar: () => void;
  verAlertas: () => void;
} & Abrir) {
  const [grupo, setGrupo] = useState<string | null>(null);
  const [item, setItem] = useState<string | null>(null);
  const menu = useQuery(c.menu());
  const ligada = (nome: string) =>
    nome in FERRAMENTAS_API ||
    nome in ABAS ||
    PAINEIS.includes(nome) ||
    nome === JORNADA ||
    nome.startsWith("Relatórios/");
  /** Fora do menu do usuário no core, a ferramenta não aparece aqui também (Beta aparece para todos). */
  const liberada = (nome: string) => {
    if (LOJA && !ligada(nome)) return false; // a loja recusa função que não funciona
    const slug = FERRAMENTAS_API[nome]?.slug ?? SLUG[nome];
    return !slug || (menu.data?.includes(slug) ?? false);
  };
  const grupos = toolGroups
    .map((x) => ({ ...x, items: x.items.filter((i) => liberada(`${x.name}/${i}`)) }))
    .filter((x) => x.items.length > 0);
  const sel = grupos.find((x) => x.name === grupo);

  if (!sel)
    return (
      <Estado q={menu}>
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
          {grupos.map((x) => (
            <button key={x.name} className="ck-app" onClick={() => setGrupo(x.name)}>
              <span className="ck-vi">
                <x.icon size={20} />
              </span>
              <strong>{x.name}</strong>
              {!x.items.some((i) => ligada(`${x.name}/${i}`)) && <Beta />}
            </button>
          ))}
        </div>
      </Estado>
    );

  if (sel.name === "Relatórios") return <Relatorios g={g} voltar={() => setGrupo(null)} />;

  const nome = `${sel.name}/${item}`;
  const f = item ? FERRAMENTAS_API[nome] : undefined;
  return (
    <div className="ck-stack">
      <div>
        <button className="ck-chip" onClick={() => (item ? setItem(null) : setGrupo(null))}>
          <ChevronLeft size={14} /> {item ? sel.name : "Todas as ferramentas"}
        </button>
      </div>
      {nome === JORNADA ? (
        <Jornada g={g} abrirMotorista={abrirMotorista} />
      ) : f ? (
        <TelaFerramenta
          key={nome}
          g={g}
          nome={nome}
          titulo={item!}
          f={f}
          abrir={abrir}
          abrirMotorista={abrirMotorista}
        />
      ) : item ? (
        <div className="ck-card ck-pad">
          <h2>
            {item} <Beta />
          </h2>
          <p className="ck-empty">Esta ferramenta ainda não está ligada no app.</p>
        </div>
      ) : (
        <div className="ck-apps">
          {sel.items.map((i) => {
            const n = `${sel.name}/${i}`;
            const dentro = (
              <>
                <span className="ck-vi">
                  <sel.icon size={20} />
                </span>
                <strong>{i}</strong>
                {!ligada(n) && <Beta />}
              </>
            );
            return n in ABAS ? (
              <Link key={i} to={ABAS[n as keyof typeof ABAS]} className="ck-app">
                {dentro}
              </Link>
            ) : (
              <button
                key={i}
                className="ck-app"
                onClick={() =>
                  n === "Suporte/Selma"
                    ? conversar()
                    : n === "Segurança/Eventos"
                      ? verAlertas()
                      : setItem(i)
                }
              >
                {dentro}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const URGENCIA: Record<string, Etiqueta> = {
  critica: { label: "Urgência crítica", tone: "bad" },
  alta: { label: "Urgência alta", tone: "warn" },
  media: { label: "Urgência média", tone: "info" },
};
/* Nome de exibição de cada indicador, igual ao do front web (features/ops-advisor/derive.ts). */
const INDICADOR: Record<string, string> = {
  pct_ideal: "Condução ideal",
  pct_irregular: "Condução irregular",
  km_por_litro: "Consumo médio",
  pct_horas_nao_identificadas: "Horas não identificadas",
  tempo_horas: "Tempo dirigido",
  distancia_km: "Distância percorrida",
  count_embreagem: "Uso de embreagem",
  count_freada_brusca: "Freadas bruscas",
  count_aceleracao_brusca: "Acelerações bruscas",
  count_excesso_velocidade: "Excessos de velocidade",
  pct_verde: "Faixa verde",
  pct_inercia: "Inércia",
  pct_extra_eco: "Extra econômica",
  pct_ecoroll: "Eco-roll",
  pct_baixa_velocidade: "Baixa velocidade",
  pct_marcha_lenta: "Marcha lenta",
  pct_parado_ligado_produtivo: "Parado ligado produtivo",
  pct_batendo_transmissao: "Batendo transmissão",
  pct_amarela: "Faixa amarela",
  pct_vermelha: "Faixa vermelha",
  pct_parado_acelerando: "Parado acelerando",
  pct_banguela: "MST (movimento sem tração)",
  pct_tolerancia: "Tolerância",
};
const indicador = (k: string) => INDICADOR[k] ?? k.replace(/_/g, " ");

export function Plano({ g, conversar }: { g: string; conversar: () => void }) {
  const q = useQuery(c.planoAcao(g));
  const p = q.data;
  const texto = p?.insight?.blocos?.narrativa ?? p?.insight?.texto;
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
      <div className="ck-sec">
        <span>PLANO DE AÇÃO</span>
        {p && (
          <span>
            {p.periodo.inicio.slice(8, 10)}/{p.periodo.inicio.slice(5, 7)} a{" "}
            {p.periodo.fim.slice(8, 10)}/{p.periodo.fim.slice(5, 7)}
          </span>
        )}
      </div>
      <Estado q={q}>
        {texto && (
          <div className="ck-card ck-pad gr-plano">
            <p>{texto}</p>
          </div>
        )}
        {p?.acoes_ordenadas.map((a) => (
          <div key={a.posicao} className="ck-card ck-pad gr-plano">
            <div className="ck-row">
              <strong>
                {a.posicao}. {indicador(a.chave)}
              </strong>
              {a.severidade && (
                <Tag t={URGENCIA[a.severidade] ?? { label: a.severidade, tone: "neutral" }} />
              )}
            </div>
            {a.porque && <p>{a.porque}</p>}
            {a.recomendacao && <p>{a.recomendacao}</p>}
            {a.efeito_esperado && <p>Efeito esperado: {a.efeito_esperado}</p>}
            <small className="ck-note">
              {[
                a.dono_sugerido && `Responsável sugerido: ${a.dono_sugerido}`,
                a.prazo_dias != null && `prazo: ${a.prazo_dias} dias`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </div>
        ))}
        {!p && <p className="ck-empty">Ainda não há plano de ação calculado para este cliente.</p>}
        {p && p.acoes_ordenadas.length === 0 && (
          <p className="ck-empty">Nenhuma ação pendente no período.</p>
        )}
      </Estado>
    </div>
  );
}
