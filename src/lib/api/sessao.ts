import { login as guardar, logout as esquecer, type User } from "@/lib/auth";
import { ApiError, api, getRefresh, lembrar, setTokens } from "./http";
import { groupsSchema, meSchema, okSchema, tokenSchema } from "./schemas";

export const listarClientes = (signal?: AbortSignal) =>
  api("groups", groupsSchema, { query: { limit: 1000 }, ...(signal ? { signal } : {}) });

/** Entra com o usuário da plataforma. Quem decide o que a pessoa vê é o core: um cliente abre direto,
 * mais de um (equipe SS, por exemplo) passa pela escolha. */
export async function entrar(login: string, password: string, continuar = false): Promise<User> {
  try {
    setTokens(
      await api("auth/login", tokenSchema, {
        body: { login, password, channel: "mobile" },
        auth: false,
      }),
    );
  } catch (e) {
    if (e instanceof ApiError && e.status === 401)
      throw new ApiError(401, "Usuário ou senha incorretos.");
    if (e instanceof ApiError && e.status === 429)
      throw new ApiError(429, "Muitas tentativas. Espere alguns minutos e tente de novo.");
    throw e;
  }
  try {
    const [me, clientes] = await Promise.all([api("auth/me", meSchema), listarClientes()]);
    if (clientes.length === 0)
      throw new ApiError(403, "Seu usuário ainda não tem nenhum cliente liberado.");
    const unico = clientes.length === 1 ? clientes[0] : undefined;
    const u: User = {
      role: "gestor",
      api: true,
      name: me.name?.trim() || me.login || "Gestor",
      ss: !unico,
      ...(unico ? { client: String(unico.id), clientName: unico.name } : {}),
    };
    guardar(u);
    if (continuar) lembrar(u);
    return u;
  } catch (e) {
    setTokens(null);
    throw e;
  }
}

/** Sair nunca falha para a pessoa: avisar o core é melhor esforço. */
export function sair() {
  const refresh_token = getRefresh();
  setTokens(null);
  esquecer();
  if (refresh_token)
    api("auth/logout", okSchema, { body: { refresh_token }, auth: false }).catch(() => {});
}

export const esqueciSenha = (email: string) =>
  api("auth/forgot-password", okSchema, { body: { email }, auth: false });
