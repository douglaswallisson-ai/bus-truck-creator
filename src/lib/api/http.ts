import type { z } from "zod";
import { tokenSchema } from "./schemas";

/* Cliente HTTP do app: token, uma renovação de sessão no 401 e resposta conferida pelo contrato.
 * Mesmas regras do front web: o token curto fica só na memória e o de renovação no sessionStorage. */
const REFRESH = "ss-refresh";
let access: string | null = null;
let renovando: Promise<boolean> | undefined;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export const getRefresh = () => {
  try {
    return sessionStorage.getItem(REFRESH);
  } catch {
    return null;
  }
};
export function setTokens(t: z.infer<typeof tokenSchema> | null) {
  access = t?.access_token ?? null;
  try {
    if (t) sessionStorage.setItem(REFRESH, t.refresh_token);
    else sessionStorage.removeItem(REFRESH);
  } catch {
    /* sem armazenamento, a sessão vale até recarregar */
  }
}

/** A sessão acabou: volta ao login recarregando a página, para nada ficar na memória. */
function aoExpirar() {
  setTokens(null);
  try {
    sessionStorage.removeItem("ss-user");
    localStorage.removeItem("ss-user"); // nem cai na demonstração aberta em outra aba
    sessionStorage.setItem("ss-aviso", "Sua sessão terminou. Entre de novo.");
  } catch {
    /* sem armazenamento */
  }
  window.location.assign("/login");
}

/* Várias chamadas podem precisar renovar juntas; uma só atende todas. */
function renovar(): Promise<boolean> {
  renovando ??= (async () => {
    const refresh_token = getRefresh();
    if (!refresh_token) return false;
    const t = await api("auth/refresh", tokenSchema, { body: { refresh_token }, auth: false });
    if (getRefresh() !== refresh_token) return false; // saiu ou trocou de usuário enquanto renovava
    setTokens(t);
    return true;
  })().finally(() => {
    renovando = undefined;
  });
  return renovando;
}

/** Texto do erro: o core manda `detail` como texto, objeto com `message` ou lista de campos. */
function mensagem(corpo: unknown): string | undefined {
  const d = (corpo as { detail?: unknown } | null)?.detail;
  if (typeof d === "string") return d;
  const m = (Array.isArray(d) ? d[0] : d) as { message?: unknown; msg?: unknown } | undefined;
  const t = m?.message ?? m?.msg;
  return typeof t === "string" ? t : undefined;
}

type Opcoes = {
  query?: Record<string, string | number | undefined>;
  /** Com corpo (ou `post`), a chamada é POST. */
  body?: unknown;
  post?: boolean;
  auth?: boolean;
  signal?: AbortSignal;
};

/** Faz a chamada, renova a sessão se preciso e transforma recusa em `ApiError`. */
async function chamar(
  caminho: string,
  { query = {}, body, post, auth = true, signal }: Opcoes = {},
): Promise<Response> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== "") q.set(k, String(v));
  const url = `/api/v1/${caminho}${q.size ? `?${q}` : ""}`;

  const enviar = () => {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    if (auth && access) headers["Authorization"] = `Bearer ${access}`;
    return fetch(url, {
      method: post || body !== undefined ? "POST" : "GET",
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      ...(signal ? { signal } : {}),
    }).catch((e: unknown) => {
      if (signal?.aborted) throw e;
      throw new ApiError(0, "Sem conexão. Confira a internet e tente de novo.");
    });
  };
  /** Falha de rede na renovação não derruba a sessão; recusa do core, sim. */
  const tentarRenovar = async () => {
    try {
      if (await renovar()) return;
    } catch (e) {
      if (!(e instanceof ApiError) || (e.status !== 401 && e.status !== 403)) throw e;
    }
    aoExpirar();
    throw new ApiError(401, "Sua sessão terminou. Entre de novo.");
  };

  if (auth && !access) await tentarRenovar(); // página recarregada: o token curto se perdeu
  let r = await enviar();
  if (r.status === 401 && auth) {
    await tentarRenovar();
    r = await enviar();
  }
  if (!r.ok) {
    const corpo: unknown = await r.json().catch(() => undefined);
    const padrao =
      r.status === 403 && auth
        ? "Seu usuário não tem permissão para ver isto. Peça a liberação ao administrador."
        : r.status >= 500 && r.status !== 503 && r.status !== 504
          ? "A plataforma teve um problema. Tente de novo."
          : undefined;
    throw new ApiError(r.status, padrao ?? mensagem(corpo) ?? "Não foi possível carregar.");
  }
  return r;
}

/** Um arquivo da plataforma (relatório em PDF, Excel ou CSV). */
export const apiArquivo = async (caminho: string, opcoes: Opcoes) =>
  (await chamar(caminho, opcoes)).blob();

export async function api<S extends z.ZodTypeAny>(
  caminho: string,
  schema: S,
  opcoes: Opcoes = {},
): Promise<z.output<S>> {
  const r = await chamar(caminho, opcoes);
  const corpo: unknown = await r.json().catch(() => undefined);
  const lido = schema.safeParse(corpo);
  if (!lido.success) {
    console.error(
      `Contrato diferente em ${caminho}:`,
      lido.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`),
    );
    throw new ApiError(r.status, "A plataforma respondeu em um formato inesperado.");
  }
  return lido.data as z.output<S>;
}
