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
  min: number; // minutos trabalhados
  previsto: number;
};

/** Entrada, início da pausa de 1 h e saída, em minutos: os mesmos turnos da escala. */
const TURNO: [number, number | null, number] = [360, 720, 920];
const TURNOS: Record<number, [number, number | null, number]> = {
  3: [820, 1050, 1330],
  6: [450, null, 720],
};
const hhmm = (m: number) => `${p(Math.floor(m / 60))}:${p(m % 60)}`;
export const duracao = (m: number) => `${Math.floor(Math.abs(m) / 60)}h${p(Math.abs(m) % 60)}`;
export const saldo = (m: number) => (m < 0 ? "-" : "+") + duracao(m);

export function folhaDoMes(): LinhaPonto[] {
  const hoje = new Date();
  const linhas: LinhaPonto[] = [];
  for (let dia = 1; dia < hoje.getDate(); dia++) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth(), dia);
    const dow = d.getDay();
    const data = `${p(d.getDate())}/${p(d.getMonth() + 1)} · ${DOW[dow]}`;
    if (dow === 0) {
      linhas.push({ data, batidas: [], min: 0, previsto: 0 });
      continue;
    }
    const [e, pausa, s] = TURNOS[dow] ?? TURNO;
    // variação fixa por dia, só para o exemplo
    const entrada = e + ((dia * 7) % 9);
    const saida = s + ((dia * 3) % 10);
    const descanso = pausa == null ? 0 : 60;
    linhas.push({
      data,
      batidas: [entrada, ...(pausa == null ? [] : [pausa, pausa + 60]), saida].map(hhmm),
      min: saida - entrada - descanso,
      previsto: s - e - descanso,
    });
  }
  return linhas.reverse();
}

/** Soma da folha do mês, até ontem. */
export function resumoMes() {
  const dias = folhaDoMes().filter((l) => l.previsto);
  const min = dias.reduce((n, l) => n + l.min, 0);
  const previsto = dias.reduce((n, l) => n + l.previsto, 0);
  return { min, previsto, saldo: min - previsto, dias: dias.length };
}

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
  quando: "Ontem · saída 06:20",
  km: 107,
  duracao: "2h26",
  nota: 82,
  kml: 2.6,
  metaKml: 2.8,
  faixas: { verde: 64, amarela: 24, vermelha: 12 },
  eventos: [
    { t: "07:20", tipo: "Freada brusca", onde: "Rod. Anhanguera, km 74", sev: "warn" as const },
    {
      t: "08:05",
      tipo: "Excesso de velocidade (84 km/h)",
      onde: "Rod. Bandeirantes, km 58",
      sev: "crit" as const,
    },
    {
      t: "08:46",
      tipo: "Motor ligado parado (9 min)",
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
    hora: "08:46",
    tipo: "marcha_lenta",
    titulo: "Motor ligado parado (9 min)",
    onde: "Terminal Barra Funda",
    sev: "info",
  },
  {
    ha: 1,
    hora: "08:05",
    tipo: "velocidade",
    titulo: "Excesso de velocidade (84 km/h)",
    onde: "Rod. dos Bandeirantes, km 58",
    sev: "crit",
  },
  {
    ha: 1,
    hora: "07:20",
    tipo: "freada",
    titulo: "Freada brusca",
    onde: "Rod. Anhanguera, km 74",
    sev: "warn",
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
