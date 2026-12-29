/** Selo das funções que ainda não existem na plataforma (ou que ela mesma marca como Beta). */
export function Beta() {
  return (
    <span className="ck-beta" title="Em construção: ainda não funciona com dados reais">
      Beta
    </span>
  );
}

/** Ferramentas do menu "Mais" com selo Beta, no formato "Grupo/Ferramenta". */
export const BETA_TOOLS = new Set([
  "Frota/Checklist",
  "Frota/Escala de viagem",
  "Frota/Roteirização",
  "Urbano/Padrão por linha",
  "Manutenção/Pneus",
  "Manutenção/Diagnóstico (DTC)",
  "Manutenção/Regeneração (DPF)",
  "IA Ops Advisor/Plano de ação",
  "Cadastros/Garagens",
]);
