/* Conteúdo demonstrativo das ferramentas do menu "Mais" do gestor.
 * Cada ferramenta tem indicadores (KPIs) e uma tabela de exemplo. */

export type Kpi = { label: string; valor: string; delta?: string; bom?: boolean };
export type Ferramenta = {
  kpis: Kpi[];
  colunas: string[];
  linhas: string[][];
  nota?: string;
};

export const FERRAMENTAS: Record<string, Record<string, Ferramenta>> = {
  Pessoas: {
    Motoristas: {
      kpis: [
        { label: "Ativos", valor: "8" },
        { label: "Nota média", valor: "81", delta: "▲ 3 pts", bom: true },
        { label: "CNH a vencer (90d)", valor: "1" },
      ],
      colunas: ["Motorista", "Matrícula", "Veículo", "Nota", "CNH"],
      linhas: [
        ["Carlos Oliveira", "MT-0388", "SS-1024", "96", "ok"],
        ["Marcos Paulo", "MT-0395", "SS-1042", "91", "ok"],
        ["Antônio Reis", "MT-0401", "SS-1055", "88", "ok"],
        ["João Silva", "MT-0412", "SS-1038", "82", "ok"],
        ["Pedro Santana", "MT-0420", "SS-1061", "79", "vence 02/2027"],
        ["Rafael Costa", "MT-0431", "SS-1077", "75", "vence 03/2026 ⚠️"],
      ],
    },
    "Jornada, escala e ponto": {
      kpis: [
        { label: "Pontos batidos hoje", valor: "14/16" },
        { label: "Checklists enviados", valor: "11/16" },
        { label: "Horas extras no mês", valor: "38h" },
      ],
      colunas: ["Motorista", "Escala de hoje", "Batidas", "Checklist"],
      linhas: [
        ["Carlos Oliveira", "06:00 – 15:20", "05:58 · 12:01 · 13:00", "Enviado 05:52"],
        ["Marcos Paulo", "06:00 – 15:20", "06:03 · 12:00 · 12:58", "Enviado 05:58"],
        ["Antônio Reis", "13:40 – 22:10", "13:36", "Enviado 13:31"],
        ["Pedro Santana", "06:00 – 15:20", "06:07 · 12:02 · 13:04", "Pendente"],
        ["Rafael Costa", "Folga", "—", "—"],
      ],
      nota: "A linha do João Silva reflete os registros reais feitos no app do motorista.",
    },
    Premiação: {
      kpis: [
        { label: "Prêmio do mês", valor: "R$ 4.800" },
        { label: "Elegíveis", valor: "5 de 8" },
        { label: "Economia gerada", valor: "R$ 12.300", delta: "▲ 9%", bom: true },
      ],
      colunas: ["Posição", "Motorista", "Pontos", "Prêmio estimado"],
      linhas: [
        ["1º", "Carlos Oliveira", "96", "R$ 1.500"],
        ["2º", "Marcos Paulo", "91", "R$ 1.200"],
        ["3º", "Antônio Reis", "88", "R$ 900"],
        ["4º", "João Silva", "82", "R$ 700"],
        ["5º", "Pedro Santana", "79", "R$ 500"],
      ],
    },
    "Metas e pesos da premiação": {
      kpis: [
        { label: "Indicadores na regra", valor: "5" },
        { label: "Peso em condução", valor: "40%" },
        { label: "Última revisão", valor: "out/26" },
      ],
      colunas: ["Indicador", "Peso", "Meta", "Como conta"],
      linhas: [
        ["Faixa verde", "40%", "≥ 75%", "% do tempo em condução econômica"],
        ["Consumo (km/L)", "25%", "≥ meta da linha", "média das viagens"],
        ["Eventos críticos", "20%", "0 por semana", "freadas, excessos e curvas"],
        ["Checklist em dia", "10%", "100%", "enviado antes de sair"],
        ["Pontualidade", "5%", "≥ 95%", "batidas dentro da janela"],
      ],
    },
  },

  Frota: {
    Veículos: {
      kpis: [
        { label: "Frota total", valor: "128" },
        { label: "Em operação", valor: "112" },
        { label: "Idade média", valor: "4,2 anos" },
      ],
      colunas: ["Veículo", "Placa", "Modelo", "Tipo", "Status"],
      linhas: [
        ["SS-1024", "RTH-4B28", "Mercedes-Benz Actros", "Carga", "Em movimento"],
        ["SS-1038", "FJK-7D19", "Marcopolo Paradiso", "Fretamento", "Em movimento"],
        ["SS-1042", "GHL-2A56", "Volvo FH 460", "Carga", "Parado"],
        ["SS-1055", "KPQ-9C33", "Scania K360", "Fretamento", "Em movimento"],
        ["SS-1061", "MNB-5E77", "VW Constellation", "Carga", "Parado"],
        ["SS-1077", "QWE-1F02", "Mercedes-Benz O500", "Urbano", "Manutenção"],
      ],
    },
    Tracking: {
      kpis: [
        { label: "Posições hoje", valor: "48.230" },
        { label: "Atualização média", valor: "28 s" },
        { label: "Sem sinal", valor: "2" },
      ],
      colunas: ["Veículo", "Última posição", "Velocidade", "Atualizado"],
      linhas: [
        ["SS-1024", "Rod. Pres. Dutra, km 154", "72 km/h", "há 30 s"],
        ["SS-1038", "Rod. Anhanguera, km 98", "64 km/h", "há 30 s"],
        ["SS-1042", "CD Campinas", "0 km/h", "há 1 min"],
        ["SS-1055", "Rod. Bandeirantes, km 44", "78 km/h", "há 45 s"],
        ["SS-1080", "Rod. Castello Branco, km 41", "—", "há 2 h ⚠️"],
      ],
    },
    Desempenho: {
      kpis: [
        { label: "Consumo médio", valor: "3,2 km/L", delta: "▲ 8,4%", bom: true },
        { label: "Faixa verde", valor: "62%", delta: "meta 75%" },
        { label: "Km no período", valor: "18.456" },
      ],
      colunas: ["Veículo", "km/L", "Faixa verde", "Eventos", "Tendência"],
      linhas: [
        ["SS-1024", "3,6", "81%", "0", "estável"],
        ["SS-1038", "2,6", "64%", "3", "melhorando"],
        ["SS-1042", "3,1", "72%", "1", "estável"],
        ["SS-1055", "3,4", "76%", "0", "melhorando"],
        ["SS-1061", "2,9", "58%", "2", "piorando"],
      ],
    },
    "Benchmark com o mercado": {
      kpis: [
        { label: "Sua frota", valor: "3,2 km/L" },
        { label: "Mercado (similar)", valor: "3,0 km/L" },
        { label: "Posição", valor: "Top 30%", bom: true },
      ],
      colunas: ["Indicador", "Sua frota", "Mercado", "Diferença"],
      linhas: [
        ["Consumo (carga)", "3,4 km/L", "3,1 km/L", "+9,7%"],
        ["Consumo (fretamento)", "2,9 km/L", "2,8 km/L", "+3,6%"],
        ["Faixa verde", "62%", "66%", "-4 pts"],
        ["Eventos por 1.000 km", "1,8", "2,4", "-25%"],
        ["Marcha lenta", "9,2%", "7,8%", "+1,4 pts"],
      ],
    },
    Hardware: {
      kpis: [
        { label: "Rastreadores", valor: "128" },
        { label: "Com CAN", valor: "96" },
        { label: "Falhas abertas", valor: "3" },
      ],
      colunas: ["Veículo", "Equipamento", "Firmware", "Status"],
      linhas: [
        ["SS-1024", "SS-Track 4G + CAN", "v2.4.1", "OK"],
        ["SS-1038", "SS-Track 4G + CAN + câmera", "v2.4.1", "OK"],
        ["SS-1042", "SS-Track 4G", "v2.3.9", "atualização pendente"],
        ["SS-1080", "SS-Track 4G", "v2.4.1", "sem comunicação ⚠️"],
        ["SS-1077", "SS-Track 4G + CAN", "v2.4.1", "OK"],
      ],
    },
    Combustível: {
      kpis: [
        { label: "Gasto no mês", valor: "R$ 87.400" },
        { label: "Litros", valor: "14.520 L" },
        { label: "Possível desvio", valor: "1 alerta" },
      ],
      colunas: ["Data", "Veículo", "Posto", "Litros", "R$/L"],
      linhas: [
        ["09/12", "SS-1024", "Posto Graal km 150", "380 L", "5,89"],
        ["09/12", "SS-1038", "Rede SIM Campinas", "210 L", "5,79"],
        ["08/12", "SS-1042", "Posto Ipiranga CD", "410 L", "5,95"],
        ["08/12", "SS-1061", "Shell Anhanguera", "395 L", "6,02 ⚠️"],
        ["07/12", "SS-1055", "Rede SIM Jundiaí", "250 L", "5,81"],
      ],
    },
    "Escala de viagem": {
      kpis: [
        { label: "Viagens hoje", valor: "22" },
        { label: "Cobertura", valor: "100%" },
        { label: "Trocas na semana", valor: "3" },
      ],
      colunas: ["Saída", "Rota", "Veículo", "Motorista"],
      linhas: [
        ["06:00", "Campinas → São Paulo", "SS-1038", "João Silva"],
        ["06:30", "Jundiaí → Campinas", "SS-1055", "Antônio Reis"],
        ["07:00", "CD Campinas → Dutra", "SS-1024", "Carlos Oliveira"],
        ["13:40", "Campinas → Jundiaí", "SS-1042", "Marcos Paulo"],
        ["22:00", "São Paulo → Campinas", "SS-1061", "Pedro Santana"],
      ],
    },
    Roteirização: {
      kpis: [
        { label: "Rotas ativas", valor: "14" },
        { label: "Km economizado/mês", valor: "1.240 km", bom: true },
        { label: "Paradas médias", valor: "11" },
      ],
      colunas: ["Rota", "Paradas", "Distância", "Tempo", "Status"],
      linhas: [
        ["Fretamento VTR manhã", "12", "48 km", "1h12", "otimizada"],
        ["Fretamento VTR noite", "10", "45 km", "1h05", "otimizada"],
        ["Carga CD → Dutra", "4", "186 km", "2h50", "revisar"],
        ["Urbano linha 230", "28", "22 km", "58 min", "otimizada"],
      ],
    },
    Checklist: {
      kpis: [
        { label: "Enviados hoje", valor: "11/16" },
        { label: "Com problema", valor: "2" },
        { label: "Fotos recebidas", valor: "23" },
      ],
      colunas: ["Veículo · motorista", "Status", "Problemas", "Fotos", "Enviado"],
      linhas: [
        ["SS-1024 · Carlos Oliveira", "OK", "nenhum", "2", "05:52"],
        ["SS-1042 · Marcos Paulo", "OK", "nenhum", "1", "05:58"],
        ["SS-1055 · Antônio Reis", "Atenção", "lanterna traseira", "3", "13:31"],
        ["SS-1061 · Pedro Santana", "Pendente", "—", "—", "—"],
        ["SS-1077 · Rafael Costa", "Atenção", "pneu dianteiro gasto", "2", "06:14"],
      ],
      nota: "A primeira linha reflete o checklist real enviado no app do motorista (quando houver).",
    },
    Multas: {
      kpis: [
        { label: "No trimestre", valor: "4" },
        { label: "Valor", valor: "R$ 1.260" },
        { label: "Em recurso", valor: "1" },
      ],
      colunas: ["Data", "Veículo", "Motorista", "Infração", "Valor"],
      linhas: [
        ["28/11", "SS-1061", "Pedro Santana", "Velocidade +20%", "R$ 195"],
        ["14/11", "SS-1038", "João Silva", "Faixa exclusiva", "R$ 293"],
        ["02/11", "SS-1024", "Carlos Oliveira", "Rodízio SP", "R$ 130 (recurso)"],
        ["21/10", "SS-1042", "Marcos Paulo", "Velocidade +20%", "R$ 195"],
      ],
    },
  },

  Urbano: {
    "Painel sinótico": {
      kpis: [
        { label: "Linhas ativas", valor: "6" },
        { label: "Carros na rua", valor: "18" },
        { label: "Atrasos > 5 min", valor: "2" },
      ],
      colunas: ["Linha", "Carros", "Intervalo", "Pontualidade"],
      linhas: [
        ["230 Centro – Terminal", "5", "12 min", "94%"],
        ["231 Circular Norte", "4", "15 min", "91%"],
        ["245 Bairro Alto", "3", "20 min", "88% ⚠️"],
        ["250 Expresso Sul", "6", "8 min", "97%"],
      ],
    },
    "Gestão de viagens": {
      kpis: [
        { label: "Viagens hoje", valor: "142" },
        { label: "Realizadas", valor: "138" },
        { label: "Canceladas", valor: "4" },
      ],
      colunas: ["Saída", "Linha", "Veículo", "Status"],
      linhas: [
        ["09:00", "230", "SS-2011", "Em andamento"],
        ["09:10", "250", "SS-2014", "Em andamento"],
        ["08:40", "231", "SS-2008", "Concluída"],
        ["08:20", "245", "SS-2005", "Cancelada (quebra)"],
      ],
    },
    "Padrão por linha": {
      kpis: [
        { label: "Linhas analisadas", valor: "6" },
        { label: "Fora do padrão", valor: "1" },
        { label: "Consumo médio", valor: "2,1 km/L" },
      ],
      colunas: ["Linha", "Padrão km/L", "Real km/L", "Desvio"],
      linhas: [
        ["230", "2,2", "2,1", "-4%"],
        ["231", "2,0", "2,0", "0%"],
        ["245", "2,3", "1,9", "-17% ⚠️"],
        ["250", "2,4", "2,4", "0%"],
      ],
    },
    "Contagem de passageiros": {
      kpis: [
        { label: "Passageiros hoje", valor: "12.480" },
        { label: "Pico", valor: "07h – 08h" },
        { label: "Ocupação média", valor: "68%" },
      ],
      colunas: ["Linha", "Embarques", "Ocupação média", "Pico"],
      linhas: [
        ["230", "4.120", "74%", "92% (07h)"],
        ["250", "3.890", "71%", "95% (07h)"],
        ["231", "2.610", "63%", "81% (18h)"],
        ["245", "1.860", "55%", "77% (07h)"],
      ],
    },
    "Grupos de linhas": {
      kpis: [
        { label: "Grupos", valor: "3" },
        { label: "Linhas", valor: "6" },
        { label: "Veículos vinculados", valor: "22" },
      ],
      colunas: ["Grupo", "Linhas", "Veículos", "Responsável"],
      linhas: [
        ["Troncais", "230, 250", "11", "Operação Centro"],
        ["Circulares", "231", "4", "Operação Norte"],
        ["Alimentadoras", "245, 246, 247", "7", "Operação Sul"],
      ],
    },
  },

  Fretamento: {
    Viagens: {
      kpis: [
        { label: "Hoje", valor: "22" },
        { label: "Pontualidade", valor: "96%", bom: true },
        { label: "Passageiros", valor: "870" },
      ],
      colunas: ["Saída", "Contrato", "Rota", "Ocupação"],
      linhas: [
        ["06:00", "VTR", "Campinas → São Paulo", "42/46"],
        ["06:30", "VTR", "Jundiaí → Campinas", "38/46"],
        ["07:15", "FERTRAN", "CD → Fábrica Sul", "28/32"],
        ["18:00", "VTR", "São Paulo → Campinas", "44/46"],
      ],
    },
    "Layout de assentos": {
      kpis: [
        { label: "Layouts", valor: "4" },
        { label: "Assentos máx.", valor: "50" },
        { label: "Com acessibilidade", valor: "3" },
      ],
      colunas: ["Layout", "Assentos", "Veículos", "Observação"],
      linhas: [
        ["Paradiso 46 + WC", "46", "6", "2 lugares PCD"],
        ["K360 executivo", "42", "4", "poltronas soft"],
        ["O500 urbano", "40 + 30 em pé", "8", "—"],
        ["Van executiva", "18", "2", "—"],
      ],
    },
    "Contagem de passageiros": {
      kpis: [
        { label: "Hoje", valor: "870" },
        { label: "No-show", valor: "4%" },
        { label: "Ocupação média", valor: "88%" },
      ],
      colunas: ["Viagem", "Embarcaram", "Previstos", "Ocupação"],
      linhas: [
        ["06:00 Campinas → SP", "42", "44", "91%"],
        ["06:30 Jundiaí → Campinas", "38", "40", "83%"],
        ["07:15 CD → Fábrica Sul", "28", "30", "88%"],
        ["18:00 SP → Campinas", "44", "45", "96%"],
      ],
    },
    "Cadastro de passageiros": {
      kpis: [
        { label: "Passageiros ativos", valor: "1.240" },
        { label: "Novos no mês", valor: "36" },
        { label: "Com biometria", valor: "82%" },
      ],
      colunas: ["Nome", "Contrato", "Ponto de embarque", "Status"],
      linhas: [
        ["Ana Beatriz Souza", "VTR", "Term. Campinas", "ativo"],
        ["Bruno Carvalho", "VTR", "Pq. Prado", "ativo"],
        ["Carla Dias", "FERTRAN", "Portaria CD", "ativo"],
        ["Diego Esteves", "VTR", "Term. Campinas", "suspenso"],
      ],
    },
    "Centros de custo": {
      kpis: [
        { label: "Centros", valor: "5" },
        { label: "Custo no mês", valor: "R$ 182 mil" },
        { label: "Margem média", valor: "17%" },
      ],
      colunas: ["Centro", "Contrato", "Custo/mês", "Margem"],
      linhas: [
        ["CC-01 VTR manhã", "VTR", "R$ 64 mil", "19%"],
        ["CC-02 VTR noite", "VTR", "R$ 48 mil", "16%"],
        ["CC-03 FERTRAN", "FERTRAN", "R$ 52 mil", "14%"],
        ["CC-04 eventuais", "diversos", "R$ 18 mil", "22%"],
      ],
    },
    Turnos: {
      kpis: [
        { label: "Turnos", valor: "3" },
        { label: "Motoristas/turno", valor: "5-6" },
        { label: "Cobertura", valor: "100%" },
      ],
      colunas: ["Turno", "Janela", "Motoristas", "Veículos"],
      linhas: [
        ["Manhã", "05:30 – 14:00", "6", "6"],
        ["Tarde", "13:40 – 22:10", "5", "5"],
        ["Noite", "21:30 – 06:00", "5", "5"],
      ],
    },
  },

  Segurança: {
    Eventos: {
      kpis: [
        { label: "Hoje", valor: "12" },
        { label: "Críticos", valor: "2" },
        { label: "Tratados", valor: "9" },
      ],
      colunas: ["Hora", "Veículo", "Evento", "Severidade", "Status"],
      linhas: [
        ["09:06", "SS-1038", "Excesso de velocidade 97 km/h", "crítico", "aberto"],
        ["09:01", "SS-1038", "3 frenagens bruscas em 10 min", "crítico", "aberto"],
        ["08:42", "SS-1042", "Marcha lenta 38 min", "atenção", "tratado"],
        ["08:10", "SS-1061", "Curva acentuada", "atenção", "tratado"],
        ["07:55", "SS-1055", "Frenagem brusca", "leve", "tratado"],
      ],
    },
    Videotelemetria: {
      kpis: [
        { label: "Câmeras online", valor: "46/48" },
        { label: "Clipes hoje", valor: "18" },
        { label: "Uso de celular", valor: "1 ⚠️" },
      ],
      colunas: ["Hora", "Veículo", "Detecção", "Clipe"],
      linhas: [
        ["09:06", "SS-1038", "Excesso de velocidade", "15 s"],
        ["08:31", "SS-1061", "Uso de celular ao volante", "20 s"],
        ["07:58", "SS-1024", "Fadiga (bocejo)", "12 s"],
        ["07:12", "SS-1055", "Distância curta do veículo à frente", "15 s"],
      ],
    },
  },

  Manutenção: {
    "Painel de manutenção": {
      kpis: [
        { label: "Na oficina", valor: "1" },
        { label: "Preventivas na semana", valor: "2" },
        { label: "Custo no mês", valor: "R$ 28 mil" },
      ],
      colunas: ["Veículo", "Tipo", "Descrição", "Previsão"],
      linhas: [
        ["SS-1077", "Corretiva", "Embreagem", "hoje 16h"],
        ["SS-1042", "Preventiva", "Revisão 60.000 km", "sex 12/12"],
        ["SS-1061", "Preventiva", "Troca de óleo + filtros", "sáb 13/12"],
        ["SS-1024", "Agendada", "Alinhamento", "seg 15/12"],
      ],
    },
    "Sinais do motor": {
      kpis: [
        { label: "Veículos com CAN", valor: "96" },
        { label: "Alertas ativos", valor: "3" },
        { label: "Temperatura média", valor: "88 °C" },
      ],
      colunas: ["Veículo", "Sinal", "Valor", "Referência"],
      linhas: [
        ["SS-1038", "Temp. arrefecimento", "91 °C", "≤ 95 °C"],
        ["SS-1042", "Pressão do turbo", "1,8 bar", "1,6–2,2 bar"],
        ["SS-1061", "Temp. óleo", "104 °C ⚠️", "≤ 100 °C"],
        ["SS-1024", "Nível de Arla", "38%", "≥ 20%"],
      ],
    },
    Pneus: {
      kpis: [
        { label: "Pneus monitorados", valor: "512" },
        { label: "Abaixo da pressão", valor: "6" },
        { label: "Para rodízio", valor: "12" },
      ],
      colunas: ["Veículo", "Posição", "Pressão", "Sulco", "Ação"],
      linhas: [
        ["SS-1077", "Dianteiro esq.", "98 psi", "2,1 mm ⚠️", "trocar"],
        ["SS-1061", "Traseiro dir. ext.", "92 psi ⚠️", "6,4 mm", "calibrar"],
        ["SS-1024", "Dianteiro dir.", "110 psi", "8,2 mm", "ok"],
        ["SS-1038", "Traseiro esq. int.", "106 psi", "5,8 mm", "rodízio"],
      ],
    },
    "Diagnóstico (DTC)": {
      kpis: [
        { label: "Códigos ativos", valor: "4" },
        { label: "Críticos", valor: "1" },
        { label: "Resolvidos no mês", valor: "17" },
      ],
      colunas: ["Veículo", "Código", "Descrição", "Severidade"],
      linhas: [
        ["SS-1061", "P0217", "Superaquecimento do motor", "crítico"],
        ["SS-1042", "P2002", "Eficiência do DPF abaixo do limite", "atenção"],
        ["SS-1038", "P0101", "Sensor MAF fora de faixa", "leve"],
        ["SS-1024", "U0121", "Comunicação ABS intermitente", "atenção"],
      ],
    },
    "Regeneração (DPF)": {
      kpis: [
        { label: "Saturação média", valor: "41%" },
        { label: "Acima de 80%", valor: "1" },
        { label: "Regenerações na semana", valor: "9" },
      ],
      colunas: ["Veículo", "Saturação", "Última regeneração", "Recomendação"],
      linhas: [
        ["SS-1042", "84% ⚠️", "há 6 dias", "regenerar parado hoje"],
        ["SS-1038", "52%", "há 2 dias", "normal"],
        ["SS-1024", "38%", "ontem", "normal"],
        ["SS-1061", "29%", "ontem", "normal"],
      ],
    },
  },

  Gerencial: {
    Indicadores: {
      kpis: [
        { label: "Custo/km", valor: "R$ 2,84", delta: "▼ 3%", bom: true },
        { label: "Disponibilidade", valor: "94%" },
        { label: "Km no mês", valor: "182 mil" },
      ],
      colunas: ["Indicador", "Mês atual", "Mês anterior", "Meta"],
      linhas: [
        ["Custo por km", "R$ 2,84", "R$ 2,93", "R$ 2,80"],
        ["Consumo médio", "3,2 km/L", "2,95 km/L", "3,3 km/L"],
        ["Disponibilidade da frota", "94%", "92%", "95%"],
        ["Eventos críticos", "28", "41", "< 20"],
        ["Multas", "4", "7", "0"],
      ],
    },
    "Visão operacional": {
      kpis: [
        { label: "Viagens no mês", valor: "2.410" },
        { label: "Pontualidade", valor: "95%" },
        { label: "Ocupação média", valor: "86%" },
      ],
      colunas: ["Operação", "Viagens", "Pontualidade", "Resultado"],
      linhas: [
        ["Fretamento VTR", "640", "96%", "dentro da meta"],
        ["Carga FERTRAN", "380", "93%", "atenção"],
        ["Urbano Modelo", "1.390", "95%", "dentro da meta"],
      ],
    },
  },

  "IA Ops Advisor": {
    "Diagnóstico estratégico": {
      kpis: [
        { label: "Oportunidades", valor: "3" },
        { label: "Potencial", valor: "12% diesel" },
        { label: "Confiança", valor: "alta" },
      ],
      colunas: ["Oportunidade", "Impacto", "Esforço", "Status"],
      linhas: [
        ["Reduzir marcha lenta no CD Campinas", "R$ 3.100/mês", "baixo", "em andamento"],
        ["Treino de condução (3 motoristas)", "R$ 4.800/mês", "médio", "sugerido"],
        ["Calibragem semanal de pneus", "R$ 1.900/mês", "baixo", "sugerido"],
      ],
      nota: "O plano de ação completo, com as tarefas da semana, fica na aba Selma do menu principal.",
    },
    "Plano de ação": {
      kpis: [{ label: "Tarefas", valor: "3" }],
      colunas: ["Tarefa"],
      linhas: [["O plano de ação abre na aba Selma."]],
    },
  },

  Cadastros: {
    Alarme: {
      kpis: [
        { label: "Regras ativas", valor: "12" },
        { label: "Disparos hoje", valor: "9" },
      ],
      colunas: ["Regra", "Condição", "Notifica", "Status"],
      linhas: [
        ["Velocidade rodovia", "> 90 km/h por 10 s", "gestor + motorista", "ativa"],
        ["Marcha lenta", "> 10 min parado ligado", "gestor", "ativa"],
        ["Saída de cerca", "fora da área à noite", "gestor + central", "ativa"],
        ["Temperatura motor", "> 100 °C", "manutenção", "ativa"],
      ],
    },
    Combustível: {
      kpis: [
        { label: "Postos credenciados", valor: "8" },
        { label: "Preço médio", valor: "R$ 5,88/L" },
      ],
      colunas: ["Posto", "Cidade", "Diesel S10", "Convênio"],
      linhas: [
        ["Rede SIM Campinas", "Campinas", "R$ 5,79", "sim"],
        ["Posto Graal km 150", "Jacareí", "R$ 5,89", "sim"],
        ["Shell Anhanguera", "Jundiaí", "R$ 6,02", "não"],
        ["Ipiranga CD", "Campinas", "R$ 5,95", "sim"],
      ],
    },
    Dispositivos: {
      kpis: [
        { label: "Dispositivos", valor: "134" },
        { label: "Estoque", valor: "6" },
      ],
      colunas: ["Serial", "Modelo", "Veículo", "Status"],
      linhas: [
        ["ST4-00981", "SS-Track 4G", "SS-1024", "instalado"],
        ["ST4-00994", "SS-Track 4G CAN", "SS-1038", "instalado"],
        ["ST4-01002", "SS-Track 4G", "—", "estoque"],
        ["CAM-00118", "Câmera dupla IA", "SS-1038", "instalado"],
      ],
    },
    "Equipamentos por veículo": {
      kpis: [
        { label: "Veículos equipados", valor: "128" },
        { label: "Com câmera", valor: "24" },
      ],
      colunas: ["Veículo", "Rastreador", "CAN", "Câmera", "Sensor porta"],
      linhas: [
        ["SS-1024", "sim", "sim", "não", "não"],
        ["SS-1038", "sim", "sim", "sim", "sim"],
        ["SS-1042", "sim", "sim", "não", "não"],
        ["SS-2011", "sim", "sim", "sim", "sim"],
      ],
    },
    Garagens: {
      kpis: [
        { label: "Garagens", valor: "3" },
        { label: "Capacidade", valor: "160 vagas" },
      ],
      colunas: ["Garagem", "Cidade", "Vagas", "Veículos hoje"],
      linhas: [
        ["Matriz Campinas", "Campinas", "90", "64"],
        ["Filial Jundiaí", "Jundiaí", "45", "38"],
        ["Ponto de apoio SP", "São Paulo", "25", "10"],
      ],
    },
    Grupos: {
      kpis: [
        { label: "Grupos", valor: "4" },
        { label: "Veículos agrupados", valor: "128" },
      ],
      colunas: ["Grupo", "Tipo", "Veículos", "Gestor"],
      linhas: [
        ["Carga FERTRAN", "carga", "48", "Douglas Morais"],
        ["Fretamento VTR", "fretamento", "36", "Douglas Morais"],
        ["Urbano Modelo", "urbano", "40", "Operação Centro"],
        ["Apoio", "misto", "4", "Operação"],
      ],
    },
    Linhas: {
      kpis: [
        { label: "Linhas", valor: "6" },
        { label: "Extensão total", valor: "148 km" },
      ],
      colunas: ["Linha", "Nome", "Extensão", "Paradas"],
      linhas: [
        ["230", "Centro – Terminal", "22 km", "28"],
        ["231", "Circular Norte", "18 km", "24"],
        ["245", "Bairro Alto", "26 km", "31"],
        ["250", "Expresso Sul", "30 km", "12"],
      ],
    },
    "Pontos de parada": {
      kpis: [
        { label: "Pontos", valor: "95" },
        { label: "Com abrigo", valor: "61" },
      ],
      colunas: ["Ponto", "Linhas", "Abrigo", "Acessível"],
      linhas: [
        ["Terminal Central", "230, 250", "sim", "sim"],
        ["Pq. Prado", "230", "sim", "sim"],
        ["R. das Acácias, 120", "231", "não", "não"],
        ["Fábrica Sul P2", "245", "sim", "sim"],
      ],
    },
    "Pontos e cercas": {
      kpis: [
        { label: "Pontos de interesse", valor: "18" },
        { label: "Cercas", valor: "9" },
      ],
      colunas: ["Nome", "Tipo", "Raio/área", "Uso"],
      linhas: [
        ["CD Campinas", "cerca", "polígono", "controle de pátio"],
        ["Garagem Matriz", "cerca", "400 m", "jornada"],
        ["Cliente Fábrica Sul", "ponto", "200 m", "chegada/saída"],
        ["Posto Rede SIM", "ponto", "100 m", "abastecimento"],
      ],
    },
    "Cercas com alerta": {
      kpis: [
        { label: "Cercas com alerta", valor: "5" },
        { label: "Disparos na semana", valor: "3" },
      ],
      colunas: ["Cerca", "Regra", "Janela", "Última ocorrência"],
      linhas: [
        ["Garagem Matriz", "saída não programada", "22h – 05h", "há 4 dias"],
        ["CD Campinas", "permanência > 2 h", "sempre", "ontem"],
        ["Área de risco BR-116", "entrada", "sempre", "há 12 dias"],
      ],
    },
    Unidades: {
      kpis: [
        { label: "Unidades", valor: "2" },
        { label: "Usuários vinculados", valor: "14" },
      ],
      colunas: ["Unidade", "CNPJ", "Cidade", "Frota"],
      linhas: [
        ["SS Transportes Matriz", "12.345.678/0001-00", "Campinas", "92"],
        ["SS Transportes Filial", "12.345.678/0002-81", "Jundiaí", "36"],
      ],
    },
    Usuários: {
      kpis: [
        { label: "Usuários", valor: "14" },
        { label: "Gestores", valor: "3" },
        { label: "Motoristas", valor: "8" },
      ],
      colunas: ["Nome", "Perfil", "Acesso", "Último login"],
      linhas: [
        ["Douglas Morais", "Gestor", "total", "hoje 08:40"],
        ["Sandra Lima", "Gestor", "operação urbana", "hoje 07:15"],
        ["João Silva", "Motorista", "app do motorista", "hoje 06:01"],
        ["Carlos Oliveira", "Motorista", "app do motorista", "hoje 05:49"],
      ],
    },
    Veículos: {
      kpis: [
        { label: "Cadastrados", valor: "128" },
        { label: "Documentação ok", valor: "126" },
      ],
      colunas: ["Veículo", "Placa", "Renavam", "Licenciamento"],
      linhas: [
        ["SS-1024", "RTH-4B28", "0098.****", "2026 ok"],
        ["SS-1038", "FJK-7D19", "0112.****", "2026 ok"],
        ["SS-1042", "GHL-2A56", "0120.****", "2026 ok"],
        ["SS-1080", "ZXC-8H44", "0141.****", "vence 01/2027 ⚠️"],
      ],
    },
  },

  Relatórios: {
    Operacionais: {
      kpis: [
        { label: "Modelos", valor: "12" },
        { label: "Gerados no mês", valor: "84" },
      ],
      colunas: ["Relatório", "Período", "Formato", "Último uso"],
      linhas: [
        ["Viagens por contrato", "mensal", "CSV / PDF", "ontem"],
        ["Jornada de motoristas", "semanal", "CSV", "hoje"],
        ["Paradas e ociosidade", "diário", "CSV", "hoje"],
        ["Multas e eventos", "mensal", "PDF", "há 3 dias"],
      ],
    },
    Telemetria: {
      kpis: [
        { label: "Modelos", valor: "9" },
        { label: "Agendados", valor: "4" },
      ],
      colunas: ["Relatório", "Período", "Destino", "Status"],
      linhas: [
        ["Consumo por veículo", "semanal", "e-mail gestor", "agendado"],
        ["Faixas de condução", "semanal", "e-mail gestor", "agendado"],
        ["Velocidade máxima diária", "diário", "painel", "ativo"],
        ["Sinais de motor (CAN)", "sob demanda", "CSV", "—"],
      ],
    },
    "Central de relatórios": {
      kpis: [
        { label: "Fila agora", valor: "0" },
        { label: "Tempo médio", valor: "22 s" },
      ],
      colunas: ["Gerado em", "Relatório", "Solicitante", "Download"],
      linhas: [
        ["hoje 08:12", "Jornada de motoristas", "Douglas Morais", "pronto"],
        ["hoje 07:55", "Paradas e ociosidade", "Sandra Lima", "pronto"],
        ["ontem 17:40", "Viagens por contrato", "Douglas Morais", "pronto"],
      ],
    },
  },

  "Emissão de CO₂": {
    "Painel de emissões": {
      kpis: [
        { label: "CO₂ no mês", valor: "142 t" },
        { label: "Por km", valor: "780 g/km", delta: "▼ 4%", bom: true },
        { label: "Compensação", valor: "18%" },
      ],
      colunas: ["Operação", "CO₂ no mês", "g/km", "Tendência"],
      linhas: [
        ["Carga FERTRAN", "68 t", "920 g/km", "estável"],
        ["Fretamento VTR", "41 t", "710 g/km", "caindo"],
        ["Urbano Modelo", "33 t", "640 g/km", "caindo"],
      ],
      nota: "Estimativa pelo consumo de diesel (fator 2,68 kg CO₂ por litro).",
    },
  },

  Suporte: {
    Selma: {
      kpis: [{ label: "Assistente", valor: "online" }],
      colunas: ["Canal"],
      linhas: [["O chat com a Selma abre pelo quadradinho no menu Mais."]],
    },
    "Central de ajuda": {
      kpis: [
        { label: "Chamados abertos", valor: "1" },
        { label: "Tempo de resposta", valor: "2h12" },
      ],
      colunas: ["Chamado", "Assunto", "Aberto em", "Status"],
      linhas: [
        ["#4821", "Rastreador SS-1080 sem sinal", "hoje 07:20", "em análise"],
        ["#4809", "Dúvida relatório de jornada", "ontem", "resolvido"],
        ["#4795", "Troca de chip câmera SS-2011", "há 3 dias", "resolvido"],
      ],
    },
  },
};
