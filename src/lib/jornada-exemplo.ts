/* Exemplos dos protótipos de jornada do sistema web que ainda não têm consulta na plataforma.
 * Aparecem só com o selo Beta e com nomes fictícios, nunca misturados aos dados reais. */

export const AO_VIVO = [
  {
    nome: "Motorista 1",
    veiculo: "EXE-0A01",
    agora: "Dirigindo há 4h10",
    jornada: "8h25",
    label: "Agir agora",
    tone: "bad",
    alerta: "Passou do limite de direção sem parar",
    acao: "Parar 30 min no próximo ponto seguro",
  },
  {
    nome: "Motorista 2",
    veiculo: "EXE-0A02",
    agora: "Dirigindo há 3h38",
    jornada: "5h40",
    label: "Atenção",
    tone: "warn",
    alerta: "Refeição nos próximos 20 min",
    acao: "Programar a parada de 1 h",
  },
  {
    nome: "Motorista 3",
    veiculo: "EXE-0A03",
    agora: "Parado há 0h35",
    jornada: "4h05",
    label: "Tudo certo",
    tone: "good",
    alerta: "Dentro dos limites",
    acao: "",
  },
];

export const FECHAMENTO = [
  {
    nome: "Motorista 1",
    dias: 22,
    trabalhado: "189h30",
    extra50: "11h20",
    extra100: "2h10",
    faltas: 0,
    label: "Assinado",
    tone: "good",
  },
  {
    nome: "Motorista 2",
    dias: 20,
    trabalhado: "163h15",
    extra50: "3h15",
    extra100: "—",
    faltas: 1,
    label: "Aguardando assinatura",
    tone: "warn",
  },
  {
    nome: "Motorista 3",
    dias: 21,
    trabalhado: "176h40",
    extra50: "8h40",
    extra100: "—",
    faltas: 0,
    label: "Falta conferir",
    tone: "bad",
  },
];
