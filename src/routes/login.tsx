import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Eye, EyeOff, LogIn, ShieldCheck, Truck, UserRound } from "lucide-react";
import { getUser, login, type Role } from "@/lib/auth";
import selma from "@/assets/selma-portrait.png";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar | SS Telemática" },
      { name: "description", content: "Acesse o app da SS Telemática como gestor ou motorista." },
    ],
  }),
  component: LoginPage,
});

const PROFILES: Record<Role, { name: string; sub: string; user: string }> = {
  gestor: { name: "Douglas Morais", sub: "Gestor de frota", user: "douglas.morais" },
  motorista: { name: "João Silva", sub: "Motorista · SS-1038", user: "joao.silva" },
};

function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("gestor");
  const [user, setUser] = useState(PROFILES.gestor.user);
  const [pass, setPass] = useState("demo1234");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light";
    const u = getUser();
    if (u) navigate({ to: u.role === "motorista" ? "/motorista" : "/" });
  }, [navigate]);

  const pick = (r: Role) => {
    setRole(r);
    setUser(PROFILES[r].user);
  };

  const enter = (e?: { preventDefault: () => void }) => {
    e?.preventDefault();
    setBusy(true);
    const p = PROFILES[role];
    login({
      role,
      name: p.name,
      ...(role === "motorista" ? { driverId: "SS-1038" } : {}),
    });
    setTimeout(() => navigate({ to: role === "motorista" ? "/motorista" : "/" }), 350);
  };

  return (
    <div className="cockpit ck-login" data-mode="light">
      <div className="ck-login-box">
        <div className="ck-brand ck-login-brand">
          <i>
            <span>SS</span>
          </i>
          SS<em>Telemática</em>
        </div>
        <p className="ck-login-sub">Inteligência que move sua frota</p>

        <form className="ck-card ck-pad ck-login-card" onSubmit={enter}>
          <strong className="ck-login-h">Como você quer entrar?</strong>
          <div className="ck-roles">
            <button
              type="button"
              className="ck-role"
              aria-pressed={role === "gestor"}
              onClick={() => pick("gestor")}
            >
              <span className="ck-vi">
                <ShieldCheck size={20} />
              </span>
              <strong>Gestor</strong>
              <small>Vê toda a operação</small>
            </button>
            <button
              type="button"
              className="ck-role"
              aria-pressed={role === "motorista"}
              onClick={() => pick("motorista")}
            >
              <span className="ck-vi">
                <Truck size={20} />
              </span>
              <strong>Motorista</strong>
              <small>Checklist, ponto e viagens</small>
            </button>
          </div>

          <label className="ck-field">
            <small>Usuário</small>
            <div className="ck-search">
              <UserRound size={16} />
              <input
                value={user}
                onChange={(e) => setUser(e.target.value)}
                autoComplete="username"
                placeholder="seu.usuario"
              />
            </div>
          </label>
          <label className="ck-field">
            <small>Senha</small>
            <div className="ck-search">
              <input
                type={show ? "text" : "password"}
                value={pass}
                onChange={(e) => setPass(e.target.value)}
                autoComplete="current-password"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? "Ocultar senha" : "Mostrar senha"}
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <button type="submit" className="ck-btn" disabled={busy || !user || !pass}>
            <LogIn size={17} />
            {busy ? "Entrando…" : `Entrar como ${role === "gestor" ? "gestor" : "motorista"}`}
          </button>
          <small className="ck-login-note">
            Acesso demonstrativo: qualquer usuário e senha funcionam.
          </small>
        </form>

        <div className="ck-card ck-selma ck-login-selma">
          <img src={selma} alt="" />
          <p>
            <strong>SELMA</strong>
            <b>Bem-vindo de volta!</b> Escolha o perfil para ver o app do jeito certo para você.
          </p>
        </div>
      </div>
    </div>
  );
}
