import type { CapacitorConfig } from "@capacitor/cli";

/* O appId precisa ser o mesmo do app que está na loja para chegar como atualização dele.
 * "br.com.exemplo.gestor" é provisório: trocar antes de rodar `npx cap add`. */
const config: CapacitorConfig = {
  appId: "br.com.exemplo.gestor",
  appName: "SS Telemática",
  webDir: "dist/client",
  plugins: {
    // As chamadas saem pelo próprio celular: a plataforma vê o endereço de cada pessoa e não exige CORS.
    CapacitorHttp: { enabled: true },
  },
};
export default config;
