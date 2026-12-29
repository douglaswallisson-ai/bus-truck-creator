import type { CapacitorConfig } from "@capacitor/cli";

/* App novo na loja, separado do que já existe. O appId não pode mudar depois da primeira publicação.
 * Não diz "gestor" porque a área do motorista entra neste mesmo app. */
const config: CapacitorConfig = {
  appId: "br.com.sstelematica.app",
  appName: "SS Telemática",
  webDir: "dist/client",
  plugins: {
    // As chamadas saem pelo próprio celular: a plataforma vê o endereço de cada pessoa e não exige CORS.
    CapacitorHttp: { enabled: true },
  },
};
export default config;
