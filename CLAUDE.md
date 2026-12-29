# CLAUDE.md — SS Telemática · App do gestor de frota

Leia também o `AGENTS.md` (regras do Lovable).

## O que é este projeto
App de telemetria para o **gestor de frota** da SS Telemática (ônibus de fretamento, ônibus urbano e caminhões de carga).
O projeto nasceu no Lovable como telas web. Depois foi redesenhado como app mobile-first no **modelo "Cockpit"**, escolhido pelo Douglas entre 3 propostas.
O Cockpit é inspirado no painel de instrumentos do caminhão e tem **tema claro e escuro**.

Stack: TanStack Start + React 19 + Vite + Tailwind v4 + shadcn/ui + lucide-react. Deploy pelo Lovable (Cloudflare/nitro).

## Regras importantes
- **O Lovable sincroniza com a `main`.** Não reescrever histórico (sem force push, rebase ou amend de commits já enviados). A `main` precisa sempre buildar.
- O lockfile oficial é o `bun.lock`. Se usar npm, rode `npm install --package-lock=false` e **não** commite `package-lock.json`. Dependência nova: atualize o `bun.lock` com `npx bun@1 install`.
- O dev server regenera `src/routeTree.gen.ts` só com diferença de fim de linha (CRLF). Descarte com `git checkout -- src/routeTree.gen.ts`, a não ser que você tenha criado uma rota nova.
- O app tem dois modos que **nunca se misturam**:
  - **Demonstração:** dados de exemplo fixos em `src/components/telemetry.tsx`, sempre identificados como exemplo na interface.
  - **Real:** API do SS Fleet (`ss-fleet-core`), usada como está. Nenhuma mudança de backend é feita por este projeto.
- No modo real, sem dado aparece "—", nunca zero nem número de exemplo. O que ainda não tem dado leva o selo Beta.
- O repositório é público: nada de senha, endereço da API ou nome de cliente no código. O endereço vem de `SS_API_URL` (variável só do servidor; no computador, em `.env.local`).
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
  - `src/components/gestor-real.tsx`: abas do gestor.
- Versão das lojas: `src/lib/loja.ts` (`LOJA`, `API`) e `capacitor.config.ts`. Sem demonstração, sem Beta e sem o repasse: o celular fala direto com a plataforma. O que mudar no repasse (barra das listas em `src/lib/api/listas.ts`) vale para os dois.
- Motorista (só demonstração): `src/components/driver/`, com os dados de exemplo em `data.ts`. Rotas em `src/routes/motorista.*`.
- `src/styles.css`:
  - Linhas 1–146: base Tailwind/shadcn + tokens da marca. Não mexer sem necessidade.
  - Daqui para baixo: estilos do Cockpit, todos com prefixo `ck-`.
- `src/routes/__root.tsx`: fontes Inter (texto) e Barlow Semi Condensed (números).
- `public/prototipo/app-gestor.html`: protótipo HTML estático do Cockpit (referência visual), servido em `/prototipo/app-gestor.html`.
- `src/assets/`: logo, Selma (`selma-portrait.png` e versões 3D) e imagens de material comercial.

## Layout
- **Celular (< 960px):**
  - Cabeçalho com a marca, o botão de tema (sol/lua) e o sino de alertas.
  - Barra inferior fixa com Início, Mapa, **Selma** (foto, no centro), Frota e Condução.
- **Computador (≥ 960px):** menu lateral e conteúdo em duas colunas (`.ck-cols`). O mapa ocupa a altura toda, com o painel do veículo flutuando.
- **Tema:**
  - Atributo `data-mode="dark|light"` no `.cockpit`, salvo em `localStorage('ss-mode')`.
  - Na primeira visita segue `prefers-color-scheme`.
  - O `<html>` recebe `data-ck-mode` para pintar o fundo.

## Identidade visual (tokens `--ck-*`)
- **Marca:** azul `#2651A6`, navy `#20448C`, ciano `#32A9D9`, verde `#7FBF50`.
- **Status:** crítico `#d24b4b`, manutenção `#e0782a`.
- **Escuro (padrão):**
  - Fundo `#0c1627`.
  - Cards `#132339` / `#1a2d48`.
  - Linhas `#22385a`.
  - Texto `#eaf1fb`, secundário `#8fa1bc`.
- **Claro:**
  - Fundo `#eef2f8`.
  - Cards `#ffffff` / `#e1e8f1`.
  - Linhas `#d9e1ec`.
  - Texto `#14233b`, secundário `#66758d`.
- **Números grandes:** classe `.ck-num` (Barlow Semi Condensed, `tabular-nums`).
- **Cores de status:** em movimento = verde, parado = ciano, offline = cinza (`--ck-mut`), manutenção = laranja. Evento crítico = vermelho.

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
3. Telas de perfil e configurações (com a escolha de tema) e notificações push.
4. Lojas: ícone em alta, `appId` definitivo e teste em aparelho (Capacitor já configurado).
