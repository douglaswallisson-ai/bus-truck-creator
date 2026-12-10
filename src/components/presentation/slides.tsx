import type { ReactNode } from "react";
import {
  ArrowRight,
  BarChart3,
  BrainCircuit,
  BusFront,
  Check,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  Fuel,
  Gauge,
  MapPinned,
  MessageSquareText,
  MonitorCheck,
  Route,
  ShieldCheck,
  Sparkles,
  Target,
  Truck,
  UsersRound,
  Video,
  Wrench,
  Zap,
} from "lucide-react";

import logo from "@/assets/ss-logo-oficial.png";
import selmaConversando from "@/assets/selma-3d-conversando-branco.png";
import selmaIdeia from "@/assets/selma-3d-ideia-branco.png";
import painsImage from "@/assets/ss-dores-mercado.png";
import dashboardImage from "@/assets/ss-dashboard-monitor.jpg";
import canImage from "@/assets/ss-integraveis-rede-can.jpg";
import adviserImage from "@/assets/ss-ai-ops-adviser-monitor-plano-v2.jpg";
import driverImage from "@/assets/ss-app-feedback-celular.jpg";

export type SlideDefinition = {
  id: string;
  title: string;
  section: string;
  notes: string;
  Component: () => ReactNode;
};

type SlideLayoutProps = {
  children: ReactNode;
  page: number;
  section?: string;
  title?: string;
  subtitle?: string;
  dark?: boolean;
  className?: string;
  bare?: boolean;
};

export function SlideLayout({
  children,
  page,
  section,
  title,
  subtitle,
  dark = false,
  className = "",
  bare = false,
}: SlideLayoutProps) {
  return (
    <article className={`slide-content ${dark ? "slide-dark" : "slide-light"} ${className}`}>
      <div className="slide-ambient" aria-hidden="true" />
      {!bare && (
        <header className="slide-header">
          <div className="slide-brand">
            <img src={logo} alt="SS Telemática" />
          </div>
          {section && <span className="slide-kicker slide-section">{section}</span>}
        </header>
      )}
      {(title || subtitle) && (
        <div className="slide-heading">
          {title && <h2 className="slide-title">{title}</h2>}
          {subtitle && <p className="slide-caption slide-heading-subtitle">{subtitle}</p>}
        </div>
      )}
      <main className="slide-main">{children}</main>
      <footer className="slide-footer">
        <span>SS TELEMÁTICA · INTELIGÊNCIA QUE MOVE SUA FROTA</span>
        <span className="slide-page">{String(page).padStart(2, "0")}</span>
      </footer>
    </article>
  );
}

function CoverSlide() {
  return (
    <SlideLayout page={1} dark bare className="slide-cover">
      <div className="cover-brand"><img src={logo} alt="SS Telemática" /></div>
      <div className="cover-copy">
        <span className="slide-kicker cover-kicker">GESTÃO INTELIGENTE DE FROTAS</span>
        <h1 className="slide-title-lg">Inteligência que<br />move sua frota.</h1>
        <p className="slide-body-lg">Dados do veículo, pessoas engajadas e decisões que viram ação.</p>
        <div className="cover-tags slide-badge">
          <span>Fretamento</span><span>Transporte urbano</span><span>Carga</span>
        </div>
      </div>
      <div className="cover-visual" aria-hidden="true">
        <div className="cover-orbit cover-orbit-one" />
        <div className="cover-orbit cover-orbit-two" />
        <div className="cover-selma-disc"><img src={selmaConversando} alt="" /></div>
        <div className="cover-float-card cover-float-one"><Gauge /><span><b>Condução</b><small>Feedback que desenvolve</small></span></div>
        <div className="cover-float-card cover-float-two"><BrainCircuit /><span><b>AI Ops Adviser</b><small>Dados em plano de ação</small></span></div>
      </div>
      <div className="cover-edition slide-chrome">APRESENTAÇÃO COMERCIAL · 2026</div>
    </SlideLayout>
  );
}

const pains = [
  { icon: CircleDollarSign, title: "Custos sob pressão", text: "Combustível, manutenção e disponibilidade disputando a mesma margem." },
  { icon: ShieldCheck, title: "Segurança todos os dias", text: "Riscos de condução que precisam ser percebidos antes de virarem ocorrência." },
  { icon: BarChart3, title: "Informação fragmentada", text: "Dados espalhados em sistemas, relatórios e rotinas que não conversam." },
];

function ChallengeSlide() {
  return (
    <SlideLayout page={2} section="O CENÁRIO" title="O desafio não é ter dados. É decidir com eles." subtitle="A operação já produz sinais o tempo inteiro. O valor aparece quando eles chegam ao gestor com contexto e prioridade.">
      <div className="challenge-layout">
        <div className="pain-list">
          {pains.map(({ icon: Icon, title, text }, index) => (
            <div className="pain-item" key={title}>
              <span className="slide-caption pain-index">0{index + 1}</span>
              <div className="slide-icon-box"><Icon /></div>
              <div><h3 className="slide-body-lg">{title}</h3><p className="slide-body">{text}</p></div>
            </div>
          ))}
        </div>
        <div className="pain-visual"><img src={painsImage} alt="Representação de custos, segurança e dados dispersos na operação" /></div>
      </div>
    </SlideLayout>
  );
}

const movements = [
  { number: "01", name: "CONTROLE", icon: MapPinned, title: "Enxergar a operação", text: "Localização, consumo, utilização e comportamento de condução em uma leitura única.", tone: "cyan" },
  { number: "02", name: "ENGAJAMENTO", icon: UsersRound, title: "Desenvolver pessoas", text: "Feedback próximo, claro e contínuo para transformar informação em melhores hábitos.", tone: "blue" },
  { number: "03", name: "DECISÃO", icon: BrainCircuit, title: "Agir com prioridade", text: "Inteligência artificial para recomendar o que merece atenção agora e qual ação tomar.", tone: "green" },
];

function PlatformSlide() {
  return (
    <SlideLayout page={3} section="A PROPOSTA" title="Uma plataforma. Três movimentos." subtitle="Do sinal do veículo à decisão do gestor, com uma jornada que evolui junto com a operação." dark>
      <div className="movement-grid">
        {movements.map(({ number, name, icon: Icon, title, text, tone }) => (
          <div className={`movement-card movement-${tone}`} key={name}>
            <div className="movement-top"><span className="slide-caption">{number}</span><Icon /></div>
            <span className="slide-kicker">{name}</span>
            <h3 className="slide-subtitle">{title}</h3>
            <p className="slide-body">{text}</p>
            <div className="movement-line" />
          </div>
        ))}
      </div>
      <div className="platform-statement slide-body-lg"><Zap /> Telemetria deixa de ser relatório e passa a fazer parte da rotina de gestão.</div>
    </SlideLayout>
  );
}

function OperationSlide() {
  return (
    <SlideLayout page={4} section="O PRODUTO" title="Visão completa da operação" subtitle="Indicadores essenciais para acompanhar a frota e conversar com o negócio.">
      <div className="product-layout">
        <div className="product-copy">
          {[
            [MapPinned, "Onde está cada veículo", "Posição, status e utilização para uma operação mais previsível."],
            [Fuel, "Como a frota consome", "Consumo, ociosidade e eficiência para orientar decisões de custo."],
            [Gauge, "Como as pessoas conduzem", "Comportamento e eventos para apoiar segurança e desenvolvimento."],
          ].map(([Icon, title, text]) => {
            const ItemIcon = Icon as typeof MapPinned;
            return <div className="product-benefit" key={String(title)}><ItemIcon /><div><h3 className="slide-body-lg">{String(title)}</h3><p className="slide-body">{String(text)}</p></div></div>;
          })}
          <div className="slide-badge product-note">UMA VISÃO PARA GESTÃO, OPERAÇÃO E MANUTENÇÃO</div>
        </div>
        <div className="monitor-stage"><img src={dashboardImage} alt="Monitor exibindo o painel de indicadores da SS Telemática" /><span className="slide-chrome image-disclaimer">Imagem ilustrativa</span></div>
      </div>
    </SlideLayout>
  );
}

function CanSlide() {
  return (
    <SlideLayout page={5} dark bare className="slide-image-full">
      <img className="slide-full-asset" src={canImage} alt="Sinais integráveis diretamente da rede CAN dos veículos" />
    </SlideLayout>
  );
}

function AdviserSlide() {
  return (
    <SlideLayout page={6} section="INTELIGÊNCIA ARTIFICIAL" title="Menos análise parada. Mais próxima ação." subtitle="A Selma e o AI Ops Adviser organizam os sinais e transformam análise em um plano de ação priorizado.">
      <div className="adviser-layout">
        <div className="adviser-visual"><img src={adviserImage} alt="Monitor exibindo um plano de ação criado pelo AI Ops Adviser" /><span className="slide-chrome image-disclaimer">Imagem ilustrativa</span></div>
        <div className="action-stack">
          <div className="selma-mini"><img src={selmaIdeia} alt="Selma" /><span className="slide-caption">“Não é só apontar o desvio. É mostrar por onde começar.”</span></div>
          {[
            ["01", "Priorizar", "O que tem maior impacto e precisa de atenção primeiro."],
            ["02", "Recomendar", "Qual ação faz sentido para cada situação encontrada."],
            ["03", "Acompanhar", "O que foi tratado e como a operação respondeu."],
          ].map(([n, title, text]) => <div className="action-item" key={n}><b className="slide-caption">{n}</b><div><h3 className="slide-body-lg">{title}</h3><p className="slide-caption">{text}</p></div><ChevronRight /></div>)}
        </div>
      </div>
    </SlideLayout>
  );
}

function DriverSlide() {
  return (
    <SlideLayout page={7} section="PESSOAS" title="A mudança acontece atrás do volante" subtitle="O motorista recebe feedback compreensível e o gestor acompanha a evolução da condução.">
      <div className="driver-layout">
        <div className="driver-phone"><img src={driverImage} alt="Celular exibindo feedback de condução para o motorista" /><span className="slide-chrome image-disclaimer">Imagem ilustrativa</span></div>
        <div className="driver-story">
          <div className="driver-quote slide-subtitle">Tecnologia para desenvolver,<br /><em>não apenas para pontuar.</em></div>
          {[
            [Video, "Perceber", "Eventos e padrões de condução ganham contexto."],
            [MessageSquareText, "Conversar", "Feedback claro, no momento certo e com linguagem simples."],
            [Target, "Evoluir", "Metas e acompanhamento para construir uma rotina melhor."],
          ].map(([Icon, title, text], index) => {
            const ItemIcon = Icon as typeof Video;
            return <div className="driver-step" key={String(title)}><span className="slide-caption">0{index + 1}</span><ItemIcon /><div><h3 className="slide-body-lg">{String(title)}</h3><p className="slide-body">{String(text)}</p></div></div>;
          })}
        </div>
      </div>
    </SlideLayout>
  );
}

const packages = [
  { name: "SS Start", label: "CONTROLE", icon: MapPinned, text: "Para construir a base da gestão com indicadores essenciais.", features: ["Localização e utilização", "Consumo e eficiência", "Comportamento de condução"], tone: "cyan" },
  { name: "SS Performance", label: "ENGAJAMENTO", icon: UsersRound, text: "Para aproximar gestores e motoristas da melhoria contínua.", features: ["Vídeo telemetria", "Feedback de condução", "Rotinas de desenvolvimento"], tone: "blue", featured: true },
  { name: "SS Evolution", label: "DECISÃO", icon: BrainCircuit, text: "Para transformar dados em prioridades e planos de ação.", features: ["AI Ops Adviser", "Recomendações por IA", "Acompanhamento de ações"], tone: "green" },
];

function PackagesSlide() {
  return (
    <SlideLayout page={8} section="SOLUÇÕES" title="Uma solução para cada momento da frota" subtitle="Comece pela necessidade atual e evolua sem perder a continuidade da operação." dark>
      <div className="package-grid">
        {packages.map(({ name, label, icon: Icon, text, features, tone, featured }) => (
          <div className={`package-card package-${tone} ${featured ? "package-featured" : ""}`} key={name}>
            {featured && <span className="slide-badge package-flag">JORNADA COMPLETA DE ENGAJAMENTO</span>}
            <div className="package-icon"><Icon /></div>
            <span className="slide-kicker">{label}</span>
            <h3 className="slide-subtitle">{name}</h3>
            <p className="slide-body">{text}</p>
            <ul>{features.map(feature => <li className="slide-body" key={feature}><Check />{feature}</li>)}</ul>
          </div>
        ))}
      </div>
    </SlideLayout>
  );
}

function ResultsSlide() {
  return (
    <SlideLayout page={9} section="VALOR PARA O NEGÓCIO" title="O resultado precisa caber na sua operação" subtitle="Uma estrutura para construir o business case com a linha de base e as metas reais do cliente.">
      <div className="result-grid">
        {[
          [Fuel, "Eficiência", "Consumo e custo por quilômetro", "META DE EFICIÊNCIA"],
          [ShieldCheck, "Segurança", "Eventos e exposição ao risco", "META DE SEGURANÇA"],
          [Wrench, "Disponibilidade", "Previsibilidade e manutenção", "META DE DISPONIBILIDADE"],
        ].map(([Icon, title, text, placeholder]) => {
          const ItemIcon = Icon as typeof Fuel;
          return <div className="result-card" key={String(title)}><ItemIcon /><h3 className="slide-subtitle">{String(title)}</h3><p className="slide-body">{String(text)}</p><div className="result-placeholder"><span className="slide-kicker">PREENCHER COM DADOS REAIS</span><b className="slide-body-lg">[{String(placeholder)}]</b></div></div>;
        })}
      </div>
      <div className="results-note slide-body"><ClipboardCheck /> Antes da proposta: registrar a linha de base, alinhar a meta e combinar como o resultado será acompanhado.</div>
    </SlideLayout>
  );
}

const implementation = [
  { n: "01", icon: Target, title: "Diagnóstico", text: "Entender a frota, os desafios e os indicadores que importam." },
  { n: "02", icon: MonitorCheck, title: "Conexão", text: "Configurar veículos, acessos, sinais e a visão da operação." },
  { n: "03", icon: UsersRound, title: "Adoção", text: "Envolver as pessoas e colocar a solução na rotina de gestão." },
  { n: "04", icon: Route, title: "Evolução", text: "Acompanhar resultados e ampliar a maturidade da operação." },
];

function ImplementationSlide() {
  return (
    <SlideLayout page={10} section="COMEÇANDO JUNTOS" title="Implantação próxima. Evolução contínua." subtitle="Uma jornada simples para tirar a solução do papel e fazer a tecnologia trabalhar pela operação." dark>
      <div className="implementation-track">
        {implementation.map(({ n, icon: Icon, title, text }) => <div className="implementation-step" key={n}><span className="slide-caption implementation-number">{n}</span><div className="implementation-icon"><Icon /></div><h3 className="slide-subtitle">{title}</h3><p className="slide-body">{text}</p></div>)}
      </div>
      <div className="implementation-callout slide-body-lg"><BusFront /> Tecnologia, método e acompanhamento para gerar valor desde o início.</div>
    </SlideLayout>
  );
}

function ClosingSlide() {
  return (
    <SlideLayout page={11} dark bare className="slide-closing">
      <div className="closing-brand"><img src={logo} alt="SS Telemática" /></div>
      <div className="closing-copy">
        <span className="slide-kicker">PRÓXIMO PASSO</span>
        <h2 className="slide-title-lg">Vamos construir o<br />próximo resultado<br />da sua frota?</h2>
        <p className="slide-body-lg">Começamos com um diagnóstico da sua operação e dos indicadores que você quer transformar.</p>
        <div className="closing-cta slide-body-lg">Agendar diagnóstico <ArrowRight /></div>
      </div>
      <div className="closing-visual"><div className="closing-disc"><img src={selmaConversando} alt="Selma, avatar da SS Telemática" /></div></div>
      <div className="contact-card">
        <span className="slide-kicker">SEU CONTATO SS</span>
        <b className="slide-body-lg">[NOME DO CONSULTOR]</b>
        <span className="slide-body">[E-MAIL] · [TELEFONE]</span>
      </div>
    </SlideLayout>
  );
}

export const slides: SlideDefinition[] = [
  { id: "capa", title: "Inteligência que move sua frota", section: "Abertura", notes: "Apresentar a SS Telemática e combinar o objetivo da conversa: entender a operação antes de falar em funcionalidades.", Component: CoverSlide },
  { id: "cenario", title: "O desafio não é ter dados", section: "Cenário", notes: "Investigar quais dessas dores são mais relevantes para o cliente e como elas aparecem na rotina atual.", Component: ChallengeSlide },
  { id: "plataforma", title: "Uma plataforma. Três movimentos.", section: "Proposta", notes: "Explicar a jornada de controle, engajamento e decisão sem assumir que todo cliente precisa começar pelo mesmo ponto.", Component: PlatformSlide },
  { id: "operacao", title: "Visão completa da operação", section: "Produto", notes: "Demonstrar como os indicadores essenciais ajudam a tirar a gestão do achismo. Os números nas imagens são ilustrativos.", Component: OperationSlide },
  { id: "rede-can", title: "Sinais diretamente da rede CAN", section: "Tecnologia", notes: "Detalhar os sinais compatíveis com a frota do cliente e validar a disponibilidade por veículo durante o diagnóstico.", Component: CanSlide },
  { id: "ia", title: "Menos análise parada. Mais próxima ação.", section: "Inteligência artificial", notes: "Apresentar o AI Ops Adviser como apoio à decisão: priorização, recomendação e acompanhamento. Imagens e números ilustrativos.", Component: AdviserSlide },
  { id: "motorista", title: "A mudança acontece atrás do volante", section: "Pessoas", notes: "Reforçar que a proposta é desenvolver o motorista com feedback e contexto, não apenas atribuir uma pontuação.", Component: DriverSlide },
  { id: "pacotes", title: "Uma solução para cada momento da frota", section: "Soluções", notes: "Usar o diagnóstico para indicar o ponto de entrada. Confirmar escopo, condições comerciais e disponibilidade de cada pacote.", Component: PackagesSlide },
  { id: "resultados", title: "O resultado precisa caber na sua operação", section: "Valor", notes: "Substituir todos os campos entre colchetes por dados reais do cliente. Não apresentar metas ou resultados sem validação.", Component: ResultsSlide },
  { id: "implantacao", title: "Implantação próxima. Evolução contínua.", section: "Próximos passos", notes: "Alinhar responsáveis, premissas e próximos marcos. Prazos devem ser definidos somente após avaliação da frota.", Component: ImplementationSlide },
  { id: "contato", title: "Vamos construir o próximo resultado?", section: "Fechamento", notes: "Concluir com uma ação objetiva: agendar o diagnóstico. Preencher os dados do consultor antes de apresentar.", Component: ClosingSlide },
];
