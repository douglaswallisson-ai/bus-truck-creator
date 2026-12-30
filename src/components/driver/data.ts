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
  rota?: string; // chave em rotas.ts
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
    {
      turno: "06:00 – 15:20",
      servico: "Fretamento · Campinas → São Paulo",
      rota: "campinas-sao-paulo",
    },
    {
      turno: "06:00 – 15:20",
      servico: "Fretamento · Campinas → São Paulo",
      rota: "campinas-sao-paulo",
    },
    {
      turno: "13:40 – 22:10",
      servico: "Fretamento · Jundiaí → Campinas",
      rota: "jundiai-campinas",
    },
    {
      turno: "06:00 – 15:20",
      servico: "Fretamento · Campinas → São Paulo",
      rota: "campinas-sao-paulo",
    },
    {
      turno: "06:00 – 15:20",
      servico: "Fretamento · Campinas → São Paulo",
      rota: "campinas-sao-paulo",
    },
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
      ...(m.rota ? { rota: m.rota } : {}),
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
    {
      t: "07:12",
      tipo: "Excesso de velocidade (84 km/h)",
      onde: "Rod. Bandeirantes, km 58",
      sev: "crit" as const,
    },
    {
      t: "07:48",
      tipo: "Marcha lenta prolongada (9 min)",
      onde: "Terminal Barra Funda",
      sev: "info" as const,
    },
  ],
};

/* ---------------- condução no período ----------------
 * A nota é por período, até ontem, como a plataforma calcula (não por viagem).
 * Faixas: % do tempo. Eventos: quantos no período, com a meta do cliente. */
export const CONDUCAO = {
  nota: 82,
  km: 4820,
  horas: 96,
  kml: 2.6,
  evolucao: [76, 79, 74, 81, 78, 82],
  faixas: [
    { nome: "Verde", pct: 64, cor: "var(--ck-green)" },
    { nome: "Amarela", pct: 24, cor: "var(--ck-warn)" },
    { nome: "Vermelha", pct: 12, cor: "var(--ck-crit)" },
  ],
};

export type TipoEvento = "freada" | "velocidade" | "marcha_lenta";
export const INDICADORES: { id: TipoEvento; nome: string; valor: number; meta: number }[] = [
  { id: "freada", nome: "Freadas bruscas", valor: 9, meta: 4 },
  { id: "velocidade", nome: "Excessos de velocidade", valor: 3, meta: 2 },
  { id: "marcha_lenta", nome: "Paradas longas com motor ligado", valor: 5, meta: 5 },
];

export type Evento = {
  /** Dias atrás, para o exemplo ficar sempre recente. */
  ha: number;
  hora: string;
  tipo: TipoEvento;
  titulo: string;
  onde: string;
  sev: "crit" | "warn" | "info";
};
export const EVENTOS: Evento[] = [
  {
    ha: 1,
    hora: "07:12",
    tipo: "velocidade",
    titulo: "Excesso de velocidade (84 km/h)",
    onde: "Rod. dos Bandeirantes, km 58",
    sev: "crit",
  },
  {
    ha: 1,
    hora: "06:41",
    tipo: "freada",
    titulo: "Freada brusca",
    onde: "Rod. Anhanguera, km 74",
    sev: "warn",
  },
  {
    ha: 2,
    hora: "14:48",
    tipo: "marcha_lenta",
    titulo: "Motor ligado parado (9 min)",
    onde: "Terminal Barra Funda",
    sev: "info",
  },
  {
    ha: 3,
    hora: "06:39",
    tipo: "freada",
    titulo: "Freada brusca",
    onde: "Rod. Anhanguera, km 71",
    sev: "warn",
  },
  {
    ha: 5,
    hora: "15:02",
    tipo: "freada",
    titulo: "Freada brusca",
    onde: "Av. Marquês de São Vicente",
    sev: "warn",
  },
  {
    ha: 6,
    hora: "07:20",
    tipo: "velocidade",
    titulo: "Excesso de velocidade (82 km/h)",
    onde: "Rod. dos Bandeirantes, km 61",
    sev: "crit",
  },
];

/* Orientação fixa por indicador, sem inteligência artificial. */
const DICA: Record<TipoEvento, { titulo: string; texto: string }> = {
  freada: {
    titulo: "Antecipe as freadas",
    texto:
      "Olhe mais longe, guarde distância e tire o pé antes. O veículo reduz sozinho, poupa os freios e gasta menos combustível.",
  },
  velocidade: {
    titulo: "Fique dentro do limite",
    texto:
      "Confira a placa sempre que mudar de via. Manter o limite evita multa e é o que mais protege você e os passageiros.",
  },
  marcha_lenta: {
    titulo: "Desligue o motor em paradas longas",
    texto: "Parado por mais de 3 minutos, em local seguro, vale desligar o motor.",
  },
};
/** Só o que passou da meta, do mais distante para o mais próximo. */
export const dicas = () =>
  INDICADORES.filter((i) => i.valor > i.meta)
    .sort((a, b) => b.valor / b.meta - a.valor / a.meta)
    .map((i) => ({ ...i, ...DICA[i.id] }));

/* O motorista vê a própria posição, o benchmark e as 3 maiores notas, sempre sem nomes.
 * O backend deve mandar só isto: nome de colega não pode nem chegar ao celular.
 * Com poucos motoristas dá para adivinhar de quem é a nota; abaixo de 10, as 3 maiores não aparecem. */
export const RANKING = { posicao: 4, total: 32, benchmark: 79, top3: [96, 91, 88] };
export const MIN_TOP3 = 10;
