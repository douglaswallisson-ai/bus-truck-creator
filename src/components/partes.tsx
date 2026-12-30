import type { ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import { RefreshCw, type LucideIcon } from "lucide-react";
import { Orbe } from "@/components/marca";

/* Peças comuns das telas do gestor com dados reais. */

/** Carregando e falha de cada bloco, sem derrubar o resto da tela. */
export function Estado({ q, children }: { q: UseQueryResult<unknown>; children: ReactNode }) {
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
export function Num({ v, u }: { v: string; u?: string }) {
  return (
    <b className="ck-num">
      {v}
      {u && v !== "—" && v !== "…" && <em>{u}</em>}
    </b>
  );
}
export function Mais({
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

/** Abertura do Início, como no sistema web: saudação, a frase principal e os números do período. */
export function Abertura({
  ola,
  itens = [],
  children,
}: {
  ola: ReactNode;
  itens?: { v: string; l: string }[];
  children: ReactNode;
}) {
  return (
    <section className="ab">
      <div className="ab-t">
        <Orbe size={68} />
        <div>
          <p>{ola}</p>
          <h2>{children}</h2>
        </div>
      </div>
      {itens.length > 0 && (
        <dl>
          {itens.map((i) => (
            <div key={i.l}>
              <dt>{i.l}</dt>
              <dd>{i.v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

/** Cartão de indicador do sistema web: ícone, rótulo e valor. */
export function Kpi({
  icon: Icon,
  cor,
  rotulo,
  valor,
  onClick,
}: {
  icon: LucideIcon;
  cor: "leaf" | "sky" | "gold" | "coral" | "navy";
  rotulo: string;
  valor: string;
  onClick: () => void;
}) {
  return (
    <button className="kp" onClick={onClick}>
      <span className={`kp-i ${cor}`}>
        <Icon size={18} />
      </span>
      <small>{rotulo}</small>
      <b>{valor}</b>
    </button>
  );
}
