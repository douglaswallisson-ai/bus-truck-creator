import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Send, Trash2, X } from "lucide-react";
import selma from "@/assets/selma-portrait.png";
import { loadJSON, saveJSON } from "@/lib/auth";

/* Chat demonstrativo com a Selma: as respostas são simuladas no front,
 * com base nos dados de exemplo — sem conexão com IA ou backend real. */

type Perfil = "gestor" | "motorista";
type Msg = { de: "eu" | "selma"; texto: string; hora: string };

const agora = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
};

const SAUDACAO: Record<Perfil, string> = {
  gestor:
    "Oi, Douglas! 👋 Sou a Selma, sua assistente de operação. Posso falar sobre a frota, consumo, alertas, motoristas e manutenção. O que você quer saber?",
  motorista:
    "Oi, João! 👋 Sou a Selma. Posso falar sobre sua viagem, sua nota, escala, ponto e dar dicas de condução. Como posso ajudar?",
};

const SUGESTOES: Record<Perfil, string[]> = {
  gestor: [
    "Como está a frota agora?",
    "Onde posso economizar diesel?",
    "Quais alertas são críticos?",
    "Quem são os melhores motoristas?",
    "Como está a manutenção?",
  ],
  motorista: [
    "Como foi minha viagem?",
    "Como melhorar minha nota?",
    "Qual minha escala de amanhã?",
    "Quantas horas trabalhei no mês?",
    "Já posso bater o ponto?",
  ],
};

type Regra = { chaves: string[]; resposta: string };

const REGRAS: Record<Perfil, Regra[]> = {
  gestor: [
    {
      chaves: ["frota", "agora", "status", "veículo", "veiculos", "veículos", "operação"],
      resposta:
        "Agora você tem 112 de 128 veículos em operação: 86 em movimento, 26 parados e 16 offline. O SS-1038 (João Silva) está com um alerta crítico de velocidade na Anhanguera — vale olhar primeiro. 🚨",
    },
    {
      chaves: ["economi", "diesel", "combust", "consumo", "gastar", "custo"],
      resposta:
        "Encontrei 3 oportunidades que somam até 12% de diesel nesta semana: 1) marcha lenta no CD Campinas (~38 min/dia), 2) condução fora da faixa verde na rota Jundiaí → Campinas e 3) calibragem de pneus em 4 veículos. Os detalhes estão no meu plano de ação. 💡",
    },
    {
      chaves: ["alerta", "crítico", "critico", "urgente", "problema"],
      resposta:
        "Há 2 alertas críticos em aberto: excesso de velocidade (97 km/h) do SS-1038 na Anhanguera e 3 frenagens bruscas em 10 min do mesmo veículo com passageiros. Recomendo contato com o João Silva ainda hoje.",
    },
    {
      chaves: ["melhor", "motorista", "ranking", "condução", "conducao", "nota"],
      resposta:
        "Top 3 da semana: 1º Carlos Oliveira (96), 2º Marcos Paulo (91) e 3º Antônio Reis (88). O João Silva subiu para 82 — com as dicas que mandei para ele, deve passar dos 85. 🏆",
    },
    {
      chaves: ["manuten", "oficina", "pneu", "revisão", "revisao", "preventiva"],
      resposta:
        "1 veículo está em manutenção (SS-1077, previsão de liberação hoje às 16h na oficina de Jundiaí) e 2 têm preventiva vencendo esta semana. O plano preventivo completo está em Mais → Manutenção.",
    },
    {
      chaves: ["escala", "ponto", "jornada", "checklist", "equipe"],
      resposta:
        "Hoje 14 motoristas já bateram o ponto e 11 enviaram o checklist. O João Silva fez o checklist às 06:02 sem problemas apontados. A visão completa fica em Mais → Pessoas → Jornada, escala e ponto.",
    },
    {
      chaves: ["obrigad", "valeu", "ok", "legal", "show", "boa"],
      resposta: "Por nada! Estou de olho na operação — qualquer novidade eu te aviso. 😉",
    },
  ],
  motorista: [
    {
      chaves: ["viagem", "como foi", "hoje", "feedback"],
      resposta:
        "Sua viagem Campinas → São Paulo de hoje ficou com nota 82: 64% do tempo na faixa verde, 2 freadas bruscas e 1 excesso de velocidade na Bandeirantes. No geral, foi uma boa viagem! 👏",
    },
    {
      chaves: ["melhorar", "nota", "dica", "dirigir", "condução", "conducao"],
      resposta:
        "Duas dicas valem ouro: antecipe as reduções entre os km 70–78 da Anhanguera (tire o pé 300 m antes) e segure os 80 km/h na Bandeirantes. Só isso já deve levar sua nota dos 82 para 85+. 💪",
    },
    {
      chaves: ["escala", "amanhã", "amanha", "semana", "turno", "folga"],
      resposta:
        "Amanhã você está no fretamento Campinas → São Paulo, turno 06:00 – 15:20, com o Marcopolo Paradiso (FJK7D19). Sua folga é no domingo. A semana toda está na aba Escala. 📅",
    },
    {
      chaves: ["hora", "trabalhei", "banco", "folha", "saldo", "extra"],
      resposta:
        "No mês você já trabalhou 162h40 de 176h previstas, com banco de horas em +6h20 e 4h10 de extras a 50%. Nenhuma falta — tudo certinho! ✅",
    },
    {
      chaves: ["ponto", "bater", "registrar", "entrada", "saída", "saida"],
      resposta:
        "Pode sim! É só tocar em Ponto na barra de baixo e usar o reconhecimento facial. Lembre de centralizar o rosto no círculo. O próximo registro seu é a Entrada.",
    },
    {
      chaves: ["checklist", "foto", "vistoria", "caminhão", "caminhao"],
      resposta:
        "O checklist de hoje ainda está pendente. São 13 itens rapidinhos + 1 foto do veículo. Faça antes de sair da garagem, combinado? 📋",
    },
    {
      chaves: ["ranking", "posição", "posicao", "colegas"],
      resposta:
        "Você está em 4º de 8 motoristas, subiu 1 posição em relação à semana passada! O 3º lugar (Antônio, 88 pontos) está a 6 pontos de você. 🏁",
    },
    {
      chaves: ["qr", "código", "codigo", "identificar", "veículo", "veiculo"],
      resposta:
        "Para se identificar no veículo, toque no ícone de QR Code no topo e aponte a câmera para o adesivo no para-brisa. Se a câmera não ler, dá para digitar o código (ex.: SS-1038).",
    },
    {
      chaves: ["obrigad", "valeu", "ok", "legal", "show", "boa"],
      resposta: "Tamo junto, João! Boa viagem e qualquer coisa me chama. 🚛💨",
    },
  ],
};

const FALLBACK: Record<Perfil, string> = {
  gestor:
    "Boa pergunta! Nesta demonstração eu respondo sobre: status da frota, economia de diesel, alertas, ranking de motoristas, manutenção e jornada da equipe. Experimente uma das sugestões abaixo. 🙂",
  motorista:
    "Boa pergunta! Nesta demonstração eu respondo sobre: sua viagem, sua nota, escala, folha de ponto, checklist, QR Code e ranking. Experimente uma das sugestões abaixo. 🙂",
};

function responder(perfil: Perfil, texto: string): string {
  const t = texto.toLowerCase();
  for (const r of REGRAS[perfil]) {
    if (r.chaves.some((c) => t.includes(c))) return r.resposta;
  }
  return FALLBACK[perfil];
}

export function SelmaChat({ perfil, onClose }: { perfil: Perfil; onClose: () => void }) {
  const key = `ss-chat:${perfil}`;
  const [msgs, setMsgs] = useState<Msg[]>(() =>
    loadJSON<Msg[]>(key, [{ de: "selma", texto: SAUDACAO[perfil], hora: agora() }]),
  );
  const [texto, setTexto] = useState("");
  const [digitando, setDigitando] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  useEffect(() => {
    saveJSON(key, msgs);
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, digitando, key]);

  const enviar = (t?: string) => {
    const txt = (t ?? texto).trim();
    if (!txt || digitando) return;
    setTexto("");
    setMsgs((m) => [...m, { de: "eu", texto: txt, hora: agora() }]);
    setDigitando(true);
    setTimeout(
      () => {
        setMsgs((m) => [...m, { de: "selma", texto: responder(perfil, txt), hora: agora() }]);
        setDigitando(false);
        inputRef.current?.focus();
      },
      900 + Math.random() * 700,
    );
  };

  const limpar = () => {
    setMsgs([{ de: "selma", texto: SAUDACAO[perfil], hora: agora() }]);
  };

  return (
    <div className="ck-panel-wrap" onClick={onClose}>
      <section
        className="ck-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Conversa com a Selma"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="ck-panel-h">
          <button className="ck-hb ck-back" onClick={onClose} aria-label="Voltar">
            <ChevronLeft size={20} />
          </button>
          <img src={selma} alt="" className="ck-chat-av" />
          <div>
            <h2>Selma</h2>
            <small>
              <i className="ck-chat-on" /> online · assistente de IA (demonstração)
            </small>
          </div>
          <div className="ck-actions">
            <button className="ck-hb" onClick={limpar} aria-label="Limpar conversa">
              <Trash2 size={17} />
            </button>
            <button className="ck-hb ck-x" onClick={onClose} aria-label="Fechar">
              <X size={19} />
            </button>
          </div>
        </header>

        <div className="ck-chat-b" ref={bodyRef}>
          {msgs.map((m, i) => (
            <div key={i} className={`ck-msg ${m.de === "eu" ? "eu" : "selma"}`}>
              {m.texto}
              <time>{m.hora}</time>
            </div>
          ))}
          {digitando && (
            <div className="ck-msg selma ck-typing" aria-label="Selma está digitando">
              <i />
              <i />
              <i />
            </div>
          )}
        </div>

        <div className="ck-chat-sug">
          {SUGESTOES[perfil].map((s) => (
            <button key={s} className="ck-chip" onClick={() => enviar(s)}>
              {s}
            </button>
          ))}
        </div>

        <form
          className="ck-chat-f"
          onSubmit={(e) => {
            e.preventDefault();
            enviar();
          }}
        >
          <div className="ck-search" style={{ flex: 1 }}>
            <input
              ref={inputRef}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escreva sua mensagem…"
              aria-label="Mensagem para a Selma"
            />
          </div>
          <button
            type="submit"
            className="ck-btn"
            style={{ flex: "none", width: 46, padding: 0 }}
            disabled={!texto.trim() || digitando}
            aria-label="Enviar"
          >
            <Send size={18} />
          </button>
        </form>
      </section>
    </div>
  );
}
