// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

// `npm run build:loja` (modo "loja"): só as páginas, sem servidor, para o app do celular.
const loja = process.argv.includes("loja");
if (loja && !process.env["VITE_API_URL"])
  throw new Error(
    "Defina VITE_API_URL com o endereço da plataforma antes de gerar a versão da loja.",
  );

export default defineConfig({
  ...(loja ? { nitro: false as const } : {}),
  tanstackStart: {
    ...(loja ? { spa: { enabled: true, prerender: { outputPath: "/index.html" } } } : {}),
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
