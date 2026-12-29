import { useMutation, useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { Panel } from "@/components/gestor-shell";
import { perguntar, sugestoes } from "@/lib/api/consultas";

/* Conversa com a Selma pelo assistente do ss-fleet-core. A resposta vem pronta de lá, com base nos
 * dados do cliente; o que ele não tem volta como lacuna, e a tela mostra em vez de estimar. */
type Msg = { de: "eu" | "selma"; texto: string; faltou?: string[] };

export function SelmaReal({ g, nome, fechar }: { g: string; nome: string; fechar: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { de: "selma", texto: `Oi, ${nome.split(" ")[0]}! O que você quer saber da operação?` },
  ]);
  const [texto, setTexto] = useState("");
  const conversa = useRef<string | null>(null);
  const fim = useRef<HTMLDivElement>(null);
  const sug = useQuery(sugestoes(g));
  const p = useMutation({
    mutationFn: (t: string) => perguntar(g, conversa.current, t),
    onSuccess: (r) => {
      conversa.current = r.conversation.id;
      setMsgs((m) => [...m, { de: "selma", texto: r.answer.text, faltou: r.answer.gaps }]);
    },
    onError: (e, t) => {
      setMsgs((m) => [...m, { de: "selma", texto: e.message }]);
      setTexto(t); // devolve a pergunta, para não precisar escrever de novo
    },
  });
  useEffect(() => {
    fim.current?.scrollIntoView({ block: "end" });
  }, [msgs, p.isPending]);

  const enviar = (t: string) => {
    const limpo = t.trim();
    if (!limpo || p.isPending) return;
    setTexto("");
    setMsgs((m) => [...m, { de: "eu", texto: limpo }]);
    p.mutate(limpo);
  };
  return (
    <Panel title="Selma" sub="Assistente de dados" onClose={fechar}>
      <div className="gr-chat" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`ck-msg ${m.de}`} style={{ whiteSpace: "pre-line" }}>
            {m.texto}
            {m.faltou?.map((f) => (
              <small key={f} style={{ display: "block", marginTop: 6 }}>
                Sem dado: {f}
              </small>
            ))}
          </div>
        ))}
        {p.isPending && (
          <div className="ck-msg selma ck-typing" aria-label="Selma está escrevendo">
            <i />
            <i />
            <i />
          </div>
        )}
        <div ref={fim} />
      </div>
      {msgs.length === 1 && (
        <div className="gr-sug">
          {sug.data?.items.map((s) => (
            <button key={s} className="ck-chip" onClick={() => enviar(s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      <form
        className="ck-chat-f gr-form"
        onSubmit={(e) => {
          e.preventDefault();
          enviar(texto);
        }}
      >
        <div className="ck-search" style={{ flex: 1 }}>
          <input
            value={texto}
            maxLength={2000}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escreva sua pergunta"
            aria-label="Pergunta para a Selma"
          />
        </div>
        <button
          type="submit"
          className="ck-btn"
          style={{ flex: "none", width: 46, padding: 0 }}
          disabled={!texto.trim() || p.isPending}
          aria-label="Enviar"
        >
          <Send size={18} />
        </button>
      </form>
    </Panel>
  );
}
