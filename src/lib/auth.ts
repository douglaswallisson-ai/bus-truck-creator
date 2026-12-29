/* Quem está usando o app, em "ss-user".
 * - Usuário real (`api: true`): entrou pelo ss-fleet-core; os tokens ficam em lib/api/http.ts.
 * - Demonstração: só dados de exemplo, sem backend. Os dois nunca se misturam. */
import { getRefresh, lembrar } from "@/lib/api/http";
import { LOJA } from "@/lib/loja";

export type Role = "gestor" | "motorista";
export type User = {
  role: Role;
  name: string;
  /** Matrícula/identificação do motorista (quando role === "motorista") */
  driverId?: string;
  /** Entrou pela plataforma: as telas mostram dados reais */
  api?: boolean;
  /** Tem mais de um cliente (equipe SS): escolhe antes de ver a operação */
  ss?: boolean;
  /** Cliente ativo: id do grupo no core ou, na demonstração, id em lib/clients.ts */
  client?: string;
  clientName?: string;
};

/* O usuário real fica no sessionStorage, junto do token: vale só nesta aba. Assim a demonstração ou
 * outro cliente abertos em outra aba nunca trocam o que esta mostra. "Continuar conectado" só
 * recomeça a sessão quando o app abre (lib/api/http.ts). */
const KEY = "ss-user";
const ler = (onde: Storage): User | null => {
  const u = JSON.parse(onde.getItem(KEY) ?? "null") as User | null;
  return u && (u.role === "gestor" || u.role === "motorista") ? u : null;
};

export function getUser(): User | null {
  try {
    const real = getRefresh() ? ler(sessionStorage) : null;
    if (real?.api) return real;
    if (LOJA) return null; // a versão da loja não tem demonstração
    const demo = ler(localStorage);
    return demo?.api ? null : demo;
  } catch {
    return null;
  }
}

export function login(u: User) {
  try {
    (u.api ? sessionStorage : localStorage).setItem(KEY, JSON.stringify(u));
    if (u.api) lembrar(u, true);
  } catch {
    /* sem acesso ao armazenamento */
  }
}

/** Casa de cada perfil. */
export function casaDe(u: User) {
  if (u.role === "motorista") return "/motorista" as const;
  return u.ss && !u.client ? ("/clientes" as const) : ("/" as const);
}

/** Troca o cliente ativo do usuário logado. */
export function setClient(id: string, clientName?: string) {
  const u = getUser();
  if (u) login({ ...u, client: id, ...(clientName ? { clientName } : {}) });
}

/** Sai de tudo: quem deixa a sessão real nunca cai na demonstração. */
export function logout() {
  try {
    sessionStorage.removeItem(KEY);
    localStorage.removeItem(KEY);
  } catch {
    /* sem acesso ao armazenamento */
  }
}

/* Utilidades de armazenamento usadas pelo app do motorista */
export function loadJSON<T>(key: string, initial: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : initial;
  } catch {
    return initial;
  }
}

export function saveJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* sem acesso ao armazenamento */
  }
}

export function todayKey() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
