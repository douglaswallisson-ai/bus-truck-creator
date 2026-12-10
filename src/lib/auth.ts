/* Autenticação demonstrativa (somente front-end, sem backend).
 * O perfil fica salvo no localStorage em "ss-user". */

export type Role = "gestor" | "motorista";
export type User = {
  role: Role;
  name: string;
  /** Matrícula/identificação do motorista (quando role === "motorista") */
  driverId?: string;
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
