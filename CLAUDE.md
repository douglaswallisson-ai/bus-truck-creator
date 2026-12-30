# CLAUDE.md — SS Telemática · App do gestor de frota

Leia também o `AGENTS.md` (regras do Lovable).

## O que é este projeto
App de telemetria para o **gestor de frota** da SS Telemática (ônibus de fretamento, ônibus urbano e caminhões de carga).
O projeto nasceu no Lovable como telas web e virou app mobile-first. Desde 30/12/2026 usa o **visual padrão de 08/10/2026**, do bloco "Visual padrão" no fim de `src/styles.css` do `push-it-on-over`. O `ss-fleet-dash` ainda está no visual antigo, azul e arredondado: não copiar de lá. É só no **tema claro**. O prefixo `ck-` vem do modelo anterior, "Cockpit".

Stack: TanStack Start + React 19 + Vite + Tailwind v4 + shadcn/ui + lucide-react. Deploy pelo Lovable (Cloudflare/nitro).

## Regras importantes
- **O Lovable sincroniza com a `main`.** Não reescrever histórico (sem force push, rebase ou amend de commits já enviados). A `main` precisa sempre buildar.
- O lockfile oficial é o `bun.lock`. Se usar npm, rode `npm install --package-lock=false` e **não** commite `package-lock.json`. Dependência nova: atualize o `bun.lock` com `npx bun@1 install`.
- O dev server regenera `src/routeTree.gen.ts` só com diferença de fim de linha (CRLF). Descarte com `git checkout -- src/routeTree.gen.ts`, a não ser que você tenha criado uma rota nova.
- O app tem dois modos que **nunca se misturam**:
  - **Demonstração:** dados de exemplo fixos em `src/components/telemetry.tsx`, sempre identificados como exemplo na interface.
  - **Real:** API do SS Fleet (`ss-fleet-core`), usada como está. Nenhuma mudança de backend é feita por este projeto.
- No modo real, sem dado aparece "—", nunca zero nem número de exemplo. O que ainda não tem dado leva o selo Beta.
- O repositório é público: nada de senha, chave ou nome de cliente no código. O endereço da API está em `src/routes/api/v1/$.ts` por decisão do produto (30/12/2026); `SS_API_URL` (só do servidor) troca o ambiente.
- Textos da interface em português do Brasil.

## Onde está cada coisa
- `src/components/telemetry.tsx`: todo o app. Exporta `Telemetry({ view })`, usado pelas rotas:
  - `/` → `view="Visão geral"`
  - `/mapa` → `"Mapa ao vivo"`
  - `/frota` → `"Minha frota"`
  - `/conducao` → `"Condução"`
  - `/plano` → `"Plano de ação"` (aba "Selma")
- Dentro do componente:
  - Telas: `home`, `map`, `fleet`, `driving`, `plan`.
  - Painéis sobrepostos (componente `Panel`): alertas e detalhe do veículo.
  - `useShared` guarda entre rotas o tema, as tarefas concluídas, os alertas tratados, o filtro e o veículo selecionado. Cada rota monta o componente de novo.
- Modo real:
  - `src/routes/api/v1/$.ts`: repasse ao backend, com lista fechada de consultas. Endpoint novo precisa entrar nela.
  - `src/lib/api/`: chamadas, contratos Zod e sessão. O cliente (`group_id`) vai em toda chamada e chave de cache.
  - `src/lib/api/ferramentas.ts`: ferramentas do "Mais", uma definição por ferramenta, desenhadas por `src/components/ferramentas-real.tsx`.
  - `src/components/relatorios-real.tsx`: tela única dos relatórios; filtros e colunas vêm da plataforma.
  - `src/components/jornada-real.tsx`: jornada do dia, escala e espelho de ponto (só leitura). "Ao vivo" e "Fechamento" são exemplos Beta, em `src/lib/jornada-exemplo.ts`.
  - `src/components/gestor-real.tsx`: abas do gestor.
- Versão das lojas: `src/lib/loja.ts` (`LOJA`, `API`) e `capacitor.config.ts`. Sem demonstração, sem Beta e sem o repasse: o celular fala direto com a plataforma. O que mudar no repasse (barra das listas em `src/lib/api/listas.ts`) vale para os dois.
- Motorista (só demonstração): `src/components/driver/`, com os dados de exemplo em `data.ts`. Rotas em `src/routes/motorista.*`.
  - `rota.tsx` (`/motorista/rota?id=`): mapa, manobras, pontos e rotograma (Beta). Trajetos de exemplo em `rotas.ts`; longe da rota, a viagem é simulada.
- `src/styles.css`:
  - Linhas 1–146: base Tailwind/shadcn + tokens da marca. Não mexer sem necessidade.
  - Daqui para baixo: estilos do app, com prefixo `ck-`; `.ab` e `.kp` são a abertura e o cartão de indicador.
- `src/routes/__root.tsx`: cabeçalho da página. `public/app.webmanifest` e `public/icone-*.png` fazem o site abrir como app na tela inicial do celular.
- `src/components/marca.tsx`: a marca (esfera com o anel). `src/components/partes.tsx`: peças comuns.
- `src/assets/`: logo, Selma (`selma-portrait.png` e versões 3D) e imagens de material comercial.

## Layout
- **Celular (< 960px):**
  - Cabeçalho com a marca ou o cliente, o sino de alertas e Sair.
  - Barra inferior fixa com Início, Mapa, **Selma** (foto, no centro), Frota e Mais.
- **Computador (≥ 960px):** menu lateral e conteúdo em duas colunas (`.ck-cols`). O mapa ocupa a altura toda, com o painel do veículo flutuando.

## Identidade visual (tokens `--ck-*`, bloco `data-mode="light"`)
- **Cantos** de 4 px em tudo (`--ck-r`), menos fotos, pinos e pontos. **Fonte** do próprio aparelho.
- **Fundo** `#ebedef`, cartões brancos com borda `#d8dbe0` e sombra curta, texto `#3c4b64`.
- **Menu e barra inferior** `#3c4b64`; item ativo em verde escuro sólido, com letra branca.
- **Ação:** botão, link e item ativo em verde escuro `#478229` (`--ck-pri` e `--ck-cyan`, nome antigo). O verde claro `#78c052` (`--ck-hl`) só em número sobre fundo escuro.
- **Ícone de menu e cartão** (`.ck-vi`): grafite sobre cinza neutro, sem fundo verde.
- **Situação no mapa** (`--st-*`): movimento `#2f9e44`, ligado parado `#e0a526`, desligado `#7b8794`, sem sinal `#111827`.
- **Severidade:** crítico `#c0392b`, atenção `#b5590c`.
- Letra mínima de 12 px (menos a placa e os selos).

## Comandos
```bash
npm install --package-lock=false
npm run dev          # servidor local
npm run build        # precisa passar antes de qualquer push
npx tsc --noEmit     # tipagem
VITE_API_URL=... npm run build:loja   # arquivos do app do celular, em dist/client
npx prettier --write src/components/telemetry.tsx
```

## Próximos passos sugeridos
1. Ligar o app do motorista: as telas usam dados de exemplo até o backend ter login por CPF e consultas só com os dados do próprio motorista.
2. Agrupar os pinos do mapa em frotas grandes.
3. Telas de perfil e configurações e notificações push.
4. Lojas: ícone em alta e teste em aparelho (Capacitor já configurado, `appId` definido).
