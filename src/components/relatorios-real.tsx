import { useInfiniteQuery, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { ChevronLeft, Download, FileText, X } from "lucide-react";
import type { z } from "zod";
import * as c from "@/lib/api/consultas";
import { dia, n1, nomeVeiculo, simples } from "@/lib/api/formato";
import type { relatorioSchema, vehicleRef } from "@/lib/api/schemas";
import { Estado, Mais } from "@/components/partes";

/* Relatórios: a plataforma descreve os filtros e as colunas de cada um, e esta tela única os desenha. */

type Definicao = z.output<typeof relatorioSchema>;
type Filtro = Definicao["filters"][number];
type Coluna = Definicao["columns"][number];
type Valores = Record<string, string>;

/** Têm tela própria no sistema web e não passam pelo motor de relatórios. */
const FORA = new Set(["controle-passageiros", "historico-alertas"]);
const FORMATO: Record<string, string> = { pdf: "PDF", xlsx: "Excel", csv: "CSV" };

const data = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

function celula(col: Coluna, v: unknown): string {
  if (v == null || v === "") return "—";
  switch (col.type) {
    case "vehicle":
      return nomeVeiculo(v as z.output<typeof vehicleRef>);
    case "driver":
      return (v as { name?: string }).name ?? "—";
    case "boolean":
      return v ? "Sim" : "Não";
    case "date":
      return data(String(v));
    case "datetime":
      return `${data(String(v))} ${String(v).slice(11, 19)}`;
    case "minutes": {
      const m = Math.round(Number(v));
      return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
    }
    case "percent":
      return `${n1(Number(v), col.digits ?? 1)}%`;
    case "number":
      return `${n1(Number(v), col.digits ?? 2)}${col.unit ? ` ${col.unit}` : ""}`;
    default:
      return String(v);
  }
}

/** Como no sistema web: o período vai até ontem, e a escolha obrigatória já vem na primeira opção. */
function iniciais(filtros: Filtro[]): Valores {
  const v: Valores = {};
  for (const f of filtros) {
    if (f.type === "period") {
      v["start"] = dia(-(f.default_days ?? 7));
      v["end"] = dia(-1);
    } else if (f.type === "number" && f.default != null) v[f.key] = String(f.default);
    else if (f.type === "select" && f.required) v[f.key] = f.options?.[0]?.value ?? "";
  }
  return v;
}

/** Veículo ou motorista: procura pelo texto na lista do cliente. */
function Escolha({ g, f, mudar }: { g: string; f: Filtro; mudar: (v: string) => void }) {
  const [texto, setTexto] = useState("");
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const lista = useQuery(c.escolhas(g, f.type === "driver" ? "drivers" : "vehicles"));
  const alvo = simples(texto.trim());
  const achados = alvo ? (lista.data ?? []).filter((x) => simples(x.nome).includes(alvo)) : [];
  if (escolhido)
    return (
      <button
        type="button"
        className="ck-chip"
        aria-label={`Tirar ${escolhido}`}
        onClick={() => {
          setEscolhido(null);
          mudar("");
        }}
      >
        {escolhido} <X size={14} />
      </button>
    );
  return (
    <>
      <input
        value={texto}
        // Texto solto não filtra nada: sem escolher da lista, o relatório sairia da frota inteira.
        ref={(el) =>
          el?.setCustomValidity(alvo ? "Escolha uma opção da lista ou apague o texto." : "")
        }
        onChange={(e) => setTexto(e.target.value)}
        placeholder={f.required ? "Digite para procurar" : "Todos. Digite para escolher um"}
        aria-label={f.label}
      />
      {lista.isError && <small className="ck-note">{lista.error.message}</small>}
      {alvo && lista.isPending && <small className="ck-note">Carregando a lista…</small>}
      {alvo && lista.data && achados.length === 0 && (
        <small className="ck-note">Nada encontrado com esse texto.</small>
      )}
      {achados.length > 0 && (
        <div className="ck-chips">
          {achados.slice(0, 8).map((x) => (
            <button
              type="button"
              key={x.id}
              className="ck-chip"
              onClick={() => {
                setEscolhido(x.nome);
                setTexto("");
                mudar(String(x.id));
              }}
            >
              {x.nome}
            </button>
          ))}
        </div>
      )}
      {achados.length > 8 && (
        <small className="ck-note">
          Mostrando 8 de {achados.length}. Digite mais para achar o certo.
        </small>
      )}
    </>
  );
}

function Campo({
  g,
  f,
  v,
  mudar,
}: {
  g: string;
  f: Filtro;
  v: Valores;
  mudar: (chave: string, valor: string) => void;
}) {
  const rotulo = `${f.label}${f.unit ? ` (${f.unit})` : ""}`;
  if (f.type === "period")
    return (
      <fieldset className="gr-campo">
        <legend>
          {rotulo}
          {f.max_days
            ? ` (até ${f.max_days} dias${f.fleet_max_days ? `; ${f.fleet_max_days} sem escolher veículo` : ""})`
            : ""}
        </legend>
        <div className="gr-datas">
          {(["start", "end"] as const).map((k) => (
            <input
              key={k}
              type="date"
              required={f.required}
              max={dia()}
              value={v[k] ?? ""}
              aria-label={k === "start" ? "Início" : "Fim"}
              onChange={(e) => mudar(k, e.target.value)}
            />
          ))}
        </div>
      </fieldset>
    );
  if (f.type === "vehicle" || f.type === "driver")
    return (
      <fieldset className="gr-campo">
        <legend>{rotulo}</legend>
        <Escolha g={g} f={f} mudar={(x) => mudar(f.key, x)} />
      </fieldset>
    );
  return (
    <label className="gr-campo">
      <span>{rotulo}</span>
      {f.type === "select" ? (
        <select value={v[f.key] ?? ""} onChange={(e) => mudar(f.key, e.target.value)}>
          {!f.required && <option value="">Todos</option>}
          {f.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type="number"
          min={f.min ?? undefined}
          max={f.max ?? undefined}
          value={v[f.key] ?? ""}
          onChange={(e) => mudar(f.key, e.target.value)}
        />
      )}
    </label>
  );
}

function Linhas({
  g,
  d,
  filtros,
  vez,
}: {
  g: string;
  d: Definicao;
  filtros: Valores;
  vez: number;
}) {
  const q = useInfiniteQuery(c.linhasRelatorio(g, d.slug, filtros, vez));
  const [baixando, setBaixando] = useState("");
  const [erro, setErro] = useState("");
  const primeira = q.data?.pages[0];
  const linhas = q.data?.pages.flatMap((p) => p.items) ?? [];
  const ajuste = primeira?.periodo_ajustado;
  const resumo = primeira?.summary;

  const baixar = async (formato: string) => {
    setBaixando(formato);
    setErro("");
    try {
      const url = URL.createObjectURL(await c.arquivoRelatorio(g, d.slug, filtros, formato));
      const a = document.createElement("a");
      a.href = url;
      a.download =
        [d.slug, ajuste?.start ?? filtros["start"], ajuste?.end ?? filtros["end"]]
          .filter(Boolean)
          .join("-") + `.${formato}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível baixar.");
    }
    setBaixando("");
  };

  return (
    <Estado q={q as UseQueryResult<unknown>}>
      {ajuste && (
        <p className="ck-note">
          O período foi ajustado para {data(ajuste.start)} a {data(ajuste.end)}, o máximo deste
          relatório.
        </p>
      )}
      {resumo?.ate && <p className="ck-note">Dados consolidados até {data(resumo.ate)}.</p>}
      {resumo?.km_sem_motorista != null && (
        <p className="ck-note">
          Fora da lista: {n1(resumo.km_sem_motorista, 1)} km sem motorista identificado
          {resumo.pct_sem_motorista != null && ` (${n1(resumo.pct_sem_motorista, 1)}% do total)`}.
        </p>
      )}
      {linhas.length > 0 ? (
        <>
          <div className="ck-chips" role="group" aria-label="Baixar o relatório inteiro">
            {d.export_formats.map((x) => (
              <button
                key={x}
                className="ck-chip"
                disabled={baixando !== ""}
                onClick={() => void baixar(x)}
              >
                <Download size={14} /> {baixando === x ? "Gerando…" : (FORMATO[x] ?? x)}
              </button>
            ))}
          </div>
          {erro && (
            <p className="ck-note" role="alert">
              {erro}
            </p>
          )}
          <small className="ck-note">
            {primeira?.total != null
              ? `${n1(linhas.length, 0)} de ${n1(primeira.total, 0)}`
              : `Mostrando ${n1(linhas.length, 0)}`}
          </small>
        </>
      ) : (
        <p className="ck-empty">{primeira?.empty_reason ?? "Nenhuma linha com estes filtros."}</p>
      )}
      <div className="ck-vlist">
        {linhas.map((l, i) => {
          const titulo =
            d.columns.find((x) => (x.type === "vehicle" || x.type === "driver") && l[x.key]) ??
            d.columns[0]!;
          return (
            <div key={i} className="ck-card gr-rel">
              <strong>
                {titulo.type === "driver" && !l[titulo.key]
                  ? "Sem motorista identificado"
                  : celula(titulo, l[titulo.key])}
              </strong>
              <dl>
                {d.columns
                  .filter((x) => x !== titulo)
                  .map((x) => (
                    <div key={x.key}>
                      <dt>{x.header}</dt>
                      <dd>{celula(x, l[x.key])}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          );
        })}
      </div>
      <Mais q={q} />
    </Estado>
  );
}

function Leitor({ g, d }: { g: string; d: Definicao }) {
  const [v, setV] = useState(() => iniciais(d.filters));
  const [aplicado, setAplicado] = useState<{ v: Valores; vez: number } | null>(null);
  const gerar = (e: FormEvent) => {
    e.preventDefault();
    setAplicado({ v, vez: Date.now() });
  };
  return (
    <>
      <div className="ck-sec">
        <span>{d.name.toUpperCase()}</span>
        <span>{d.group_label}</span>
      </div>
      <p className="ck-note">{d.description}</p>
      <form className="ck-card ck-pad gr-filtros" onSubmit={gerar}>
        {d.filters.map((f) => (
          <Campo
            key={f.key}
            g={g}
            f={f}
            v={v}
            mudar={(k, x) => setV((antes) => ({ ...antes, [k]: x }))}
          />
        ))}
        <button className="ck-btn">
          <FileText size={17} /> Gerar relatório
        </button>
      </form>
      {aplicado?.v === v && (
        <Linhas key={aplicado.vez} g={g} d={d} filtros={aplicado.v} vez={aplicado.vez} />
      )}
      {aplicado && aplicado.v !== v && (
        <p className="ck-empty">Você mudou os filtros. Toque em Gerar relatório para atualizar.</p>
      )}
      {d.note && <p className="ck-note">{d.note}</p>}
    </>
  );
}

function Relatorio({ g, slug }: { g: string; slug: string }) {
  const q = useQuery(c.relatorio(g, slug));
  return <Estado q={q}>{q.data && <Leitor g={g} d={q.data} />}</Estado>;
}

export function Relatorios({ g, voltar }: { g: string; voltar: () => void }) {
  const [slug, setSlug] = useState<string | null>(null);
  const q = useQuery(c.catalogo(g));
  const grupos = (q.data?.groups ?? [])
    .map((x) => ({ ...x, items: x.items.filter((i) => i.kind === "report" && !FORA.has(i.slug)) }))
    .filter((x) => x.items.length > 0);
  return (
    <div className="ck-stack">
      <div>
        <button className="ck-chip" onClick={() => (slug ? setSlug(null) : voltar())}>
          <ChevronLeft size={14} /> {slug ? "Relatórios" : "Todas as ferramentas"}
        </button>
      </div>
      {slug ? (
        <Relatorio key={slug} g={g} slug={slug} />
      ) : (
        <Estado q={q}>
          {grupos.map((x) => (
            <section key={x.id} className="ck-stack">
              <div className="ck-sec">
                <span>{x.label.toUpperCase()}</span>
              </div>
              <div className="ck-vlist">
                {x.items.map((i) => (
                  <button key={i.slug} className="ck-v gr-lin" onClick={() => setSlug(i.slug)}>
                    <span className="ck-vt">
                      <strong>{i.name}</strong>
                      <small>{i.description}</small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}
          {grupos.length === 0 && (
            <p className="ck-empty">Seu usuário não tem relatórios liberados neste cliente.</p>
          )}
        </Estado>
      )}
    </div>
  );
}
