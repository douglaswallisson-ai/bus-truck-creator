/* Autenticação demonstrativa (somente front-end, sem backend).
 * O perfil fica salvo no localStorage em "ss-user". */

export type Role = "gestor" | "motorista";
export type User = {
  role: Role;
  name: string;
  /** Matrícula/identificação do motorista (quando role === "motorista") */
  driverId?: string;
  /** Equipe da SS: escolhe o cliente antes de ver a operação */
  ss?: boolean;
  /** Cliente ativo (id em lib/clients.ts) */
  client?: string;
};

const KEY = "ss-user";

export function getUser(): User | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const u = JSON.parse(raw) as User;
    if (u && (u.role === "gestor" || u.role === "motorista")) return u;
    return null;
  } catch {
    return null;
  }
}

export function login(u: User) {
  try {
    localStorage.setItem(KEY, JSON.stringify(u));
  } catch {
    /* sem acesso ao armazenamento */
  }
}

export type Perfil = "ss" | "gestor" | "motorista";

/** Descobre quem está entrando, sem perguntar.
 * DEMONSTRAÇÃO: aqui a regra olha só o texto digitado. Na versão real quem responde o perfil é o
 * backend, depois de conferir a senha; o app nunca decide sozinho o que a pessoa pode ver. */
export function identificar(texto: string): Perfil {
  const t = texto.trim().toLowerCase();
  if (/^[\d.\-\s]+$/.test(t)) return "motorista";
  if (t === "douglas.morais" || t.endsWith("@sstelematica.com.br")) return "ss";
  return "gestor";
}

/** Casa de cada perfil. */
export function casaDe(u: User) {
  if (u.role === "motorista") return "/motorista" as const;
  return u.ss && !u.client ? ("/clientes" as const) : ("/" as const);
}

/** Troca o cliente ativo do usuário logado. */
export function setClient(id: string) {
  const u = getUser();
  if (u) login({ ...u, client: id });
}

export function logout() {
  try {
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
