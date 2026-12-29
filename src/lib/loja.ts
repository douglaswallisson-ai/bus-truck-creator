/* Versão das lojas: `npm run build:loja` gera só os arquivos do celular, sem servidor.
 * - Fala direto com a plataforma (VITE_API_URL, definido só na hora de gerar).
 * - Não tem demonstração nem ferramentas Beta. */
export const LOJA = import.meta.env.MODE === "loja";
export const API = LOJA ? String(import.meta.env["VITE_API_URL"] ?? "").replace(/\/+$/, "") : "";

/** Endereço que a plataforma manda sem o domínio (o logo do cliente, por exemplo). */
export const daPlataforma = (url: string) => (url.startsWith("/") ? API + url : url);

/** Entrega um arquivo à pessoa. Dentro do app do celular não existe "baixar": abre o compartilhar. */
export async function entregar(arquivo: Blob, nome: string) {
  if (LOJA) {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Directory, Filesystem } = await import("@capacitor/filesystem");
      const { Share } = await import("@capacitor/share");
      const data = await new Promise<string>((ok, falha) => {
        const r = new FileReader();
        r.onload = () => ok(String(r.result).split(",")[1] ?? "");
        r.onerror = () => falha(new Error("Não foi possível ler o arquivo."));
        r.readAsDataURL(arquivo);
      });
      const { uri } = await Filesystem.writeFile({ path: nome, data, directory: Directory.Cache });
      // fechar o compartilhar sem escolher nada também cai no catch, e não é erro
      await Share.share({ title: nome, files: [uri] }).catch(() => {});
      return;
    }
  }
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
