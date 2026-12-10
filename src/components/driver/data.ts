/* Dados demonstrativos do app do motorista (sem conexão com a operação real). */

export const DRIVER = {
  id: "SS-1038",
  nome: "João Silva",
  matricula: "MT-0412",
  cnh: "D · vence em 08/2027",
  veiculo: { id: "SS-1038", placa: "FJK7D19", modelo: "Marcopolo Paradiso" },
};

/* ---------------- escala da semana ---------------- */
export type DiaEscala = {
  dia: string; // "Seg"
  data: string; // "09/12"
  turno: string; // "06:00 – 15:20"
  servico: string; // linha/rota
  folga?: boolean;
  hoje?: boolean;
};

const DOW = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const p = (n: number) => String(n).padStart(2, "0");

export function escalaSemana(): DiaEscala[] {
  const hoje = new Date();
  const seg = new Date(hoje);
  seg.setDate(hoje.getDate() - ((hoje.getDay() + 6) % 7)); // segunda desta semana
  const modelos = [
    { turno: "06:00 – 15:20", servico: "Fretamento · Campinas → São Paulo" },
    { turno: "06:00 – 15:20", servico: "Fretamento · Campinas → São Paulo" },
    { turno: "13:40 – 22:10", servico: "Fretamento · Jundiaí → Campinas" },
    { turno: "06:00 – 15:20", servico: "Fretamento · Campinas → São Paulo" },
    { turno: "06:00 – 15:20", servico: "Fretamento · Campinas → São Paulo" },
    { turno: "07:30 – 12:00", servico: "Reserva na garagem" },
    { turno: "", servico: "Folga", folga: true },
  ];
  return modelos.map((m, i) => {
    const d = new Date(seg);
    d.setDate(seg.getDate() + i);
    return {
      dia: DOW[d.getDay()]!,
      data: `${p(d.getDate())}/${p(d.getMonth() + 1)}`,
      turno: m.turno,
      servico: m.servico,
      ...(m.folga ? { folga: true } : {}),
      ...(d.toDateString() === hoje.toDateString() ? { hoje: true } : {}),
    };
  });
}

/* ---------------- folha de ponto (mês) ---------------- */
export type LinhaPonto = {
  data: string; // "02/12 · Seg"
  batidas: string[]; // ["06:02", "12:00", "13:00", "15:24"]
  horas: string; // "8h22"
  saldo: string; // "+0h22" | "-0h10" | "—"
  obs?: string;
};

export function folhaDoMes(): LinhaPonto[] {
  const hoje = new Date();
  const linhas: LinhaPonto[] = [];
  for (let dia = 1; dia < hoje.getDate(); dia++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), dia);
    const dow = d.getDay();
    const rot = `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${DOW[dow]}`;
    if (dow === 0) {
      linhas.push({ data: rot, batidas: [], horas: "—", saldo: "—", obs: "Folga" });
      continue;
    }
    // variação determinística, só para o exemplo
    const entradaMin = (dia * 7) % 9; // 06:00 a 06:08
    const saidaMin = 20 + ((dia * 3) % 10); // 15:20 a 15:29
    const trabalhadoMin = saidaMin - entradaMin; // jornada 8h + este resto (almoço 1h)
    const saldoMin = trabalhadoMin - 20; // previsto: 8h20
    linhas.push({
      data: rot,
      batidas: [`06:${p(entradaMin)}`, "12:00", "13:00", `15:${p(saidaMin)}`],
      horas: `8h${p(trabalhadoMin)}`,
      saldo: saldoMin >= 0 ? `+0h${p(saldoMin)}` : `-0h${p(-saldoMin)}`,
    });
  }
  return linhas.reverse();
}

export const RESUMO_MES = {
  previstas: "176h00",
  trabalhadas: "162h40",
  banco: "+6h20",
  extras50: "4h10",
  faltas: 0,
};

/* ---------------- checklist ---------------- */
export type ChecklistItem = { id: string; label: string };
export type ChecklistGroup = { nome: string; itens: ChecklistItem[] };

export const CHECKLIST: ChecklistGroup[] = [
  {
    nome: "Cabine",
    itens: [
      { id: "freios", label: "Freios de serviço e estacionamento" },
      { id: "painel", label: "Painel sem luzes de advertência" },
      { id: "buzina", label: "Buzina" },
      { id: "tacografo", label: "Tacógrafo" },
      { id: "extintor", label: "Extintor no prazo" },
      { id: "cinto", label: "Cintos de segurança" },
    ],
  },
  {
    nome: "Parte externa",
    itens: [
      { id: "pneus", label: "Pneus e calibragem" },
      { id: "farois", label: "Faróis, lanternas e setas" },
      { id: "espelhos", label: "Espelhos retrovisores" },
      { id: "parabrisa", label: "Para-brisa e limpadores" },
      { id: "vazamento", label: "Sem vazamentos visíveis" },
    ],
  },
  {
    nome: "Documentos e carga",
    itens: [
      { id: "crlv", label: "CRLV e documentos a bordo" },
      { id: "amarracao", label: "Carga amarrada / bagageiro travado" },
    ],
  },
];

export type ChecklistRegistro = {
  dia: string;
  enviadoEm: string;
  respostas: Record<string, "ok" | "nok">;
  obs: Record<string, string>;
  fotos: string[]; // dataURLs
};

/* ---------------- ponto ---------------- */
export type Batida = { hora: string; tipo: string; foto?: string };
export const TIPOS_BATIDA = ["Entrada", "Pausa", "Retorno", "Saída"] as const;

/* ---------------- Selma: feedback da viagem + ranking ---------------- */
export const VIAGEM = {
  rota: "Campinas → São Paulo",
  quando: "Hoje · saída 06:04",
  km: 98,
  duracao: "2h08",
  nota: 82,
  kml: 2.6,
  metaKml: 2.8,
  faixas: { verde: 64, amarela: 24, vermelha: 12 },
  eventos: [
    { t: "06:41", tipo: "Freada brusca", onde: "Rod. Anhanguera, km 74", sev: "warn" as const },
    { t: "07:12", tipo: "Excesso de velocidade (84 km/h)", onde: "Rod. Bandeirantes, km 58", sev: "crit" as const },
    { t: "07:48", tipo: "Marcha lenta prolongada (9 min)", onde: "Terminal Barra Funda", sev: "info" as const },
  ],
};

export const DICAS = [
  {
    tag: "ECONOMIA",
    titulo: "Antecipe as reduções na Anhanguera",
    texto:
      "Entre os km 70 e 78 você freou forte 2 vezes. Tirando o pé 300 m antes, dá para economizar combustível e poupar os freios.",
    impacto: "+0,2 km/L",
  },
  {
    tag: "SEGURANÇA",
    titulo: "Atenção à velocidade na Bandeirantes",
    texto:
      "O limite para fretamento é 80 km/h. Manter até o limite evita multas e melhora sua nota de condução.",
    impacto: "-1 evento",
  },
  {
    tag: "ROTINA",
    titulo: "Desligue o motor em paradas longas",
    texto:
      "Foram 9 min de marcha lenta no terminal. Acima de 3 min parado, vale desligar o motor.",
    impacto: "-1,2 L/dia",
  },
];

export const RANKING = [
  { nome: "Carlos Oliveira", score: 96 },
  { nome: "Marcos Paulo", score: 91 },
  { nome: "Antônio Reis", score: 88 },
  { nome: "João Silva", score: 82, eu: true },
  { nome: "Pedro Santana", score: 79 },
  { nome: "Rafael Costa", score: 75 },
  { nome: "José Martins", score: 71 },
  { nome: "Lucas Prado", score: 66 },
];

export const EVOLUCAO = [76, 79, 74, 81, 78, 82];
