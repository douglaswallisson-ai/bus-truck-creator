import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { casaDe, getUser, identificar, login, type Perfil, type User } from "@/lib/auth";
import logo from "@/assets/ss-logo-oficial.png";
import estrada from "@/assets/app/estrada.webp";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar | SS Telemática" },
      { name: "description", content: "Acesse o app da SS Telemática." },
    ],
  }),
  component: LoginPage,
});

/* Pessoas de exemplo: uma para cada perfil que o app reconhece. */
const PESSOA: Record<Perfil, User> = {
  ss: { role: "gestor", name: "Douglas Morais", ss: true },
  gestor: { role: "gestor", name: "Ana Ribeiro", client: "piloto" },
  motorista: { role: "motorista", name: "João Silva", client: "piloto", driverId: "SS-1038" },
};
const TESTE = ["douglas.morais", "ana.ribeiro", "000.000.000-00"];

/** Só números: aplica a máscara de CPF enquanto a pessoa digita. */
const mascara = (v: string) => {
  if (!/^[\d.\-\s]+$/.test(v)) return v;
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3}\.\d{3}\.\d{3})(\d)/, "$1-$2");
};

function LoginPage() {
  const navigate = useNavigate();
  const [quem, setQuem] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [erro, setErro] = useState("");
  const [esqueci, setEsqueci] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light";
    const u = getUser();
    if (u) navigate({ to: casaDe(u) });
  }, [navigate]);

  const entrar = (e: FormEvent) => {
    e.preventDefault();
    const perfil = identificar(quem);
    if (perfil === "motorista" && quem.replace(/\D/g, "").length !== 11) {
      setErro("Confira o CPF: ele precisa ter 11 números.");
      return;
    }
    setBusy(true);
    login(PESSOA[perfil]);
    setTimeout(() => navigate({ to: casaDe(PESSOA[perfil]) }), 350);
  };

  return (
    <div className="cockpit en" data-mode="light">
      <div className="en-foto">
        <img src={estrada} alt="Caminhão e ônibus da SS Telemática na estrada" />
      </div>
      <main className="en-folha">
        <form className="en-form" onSubmit={entrar}>
          <img className="en-logo" src={logo} alt="SS Telemática" width={366} height={113} />
          <h1>Entre na sua conta</h1>
          <label className="en-campo">
            <span>CPF, usuário ou e-mail</span>
            <span className="en-in">
              <input
                value={quem}
                onChange={(e) => {
                  setQuem(mascara(e.target.value));
                  setErro("");
                }}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={erro !== ""}
                aria-describedby={erro ? "en-erro" : undefined}
              />
            </span>
          </label>
          {erro && (
            <p className="en-erro" id="en-erro" role="alert">
              {erro}
            </p>
          )}
          <label className="en-campo">
            <span>Senha</span>
            <span className="en-in">
              <input
                type={ver ? "text" : "password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setVer((v) => !v)}
                aria-label={ver ? "Ocultar senha" : "Mostrar senha"}
              >
                {ver ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </span>
          </label>
          <button type="submit" className="en-go" disabled={busy || !quem.trim() || !senha}>
            {busy ? "Entrando…" : "Entrar"}
            {!busy && <ArrowRight size={19} />}
          </button>
          <button type="button" className="en-link" onClick={() => setEsqueci((v) => !v)}>
            Esqueci minha senha
          </button>
          {esqueci && (
            <p className="en-nota" role="status">
              Nesta demonstração qualquer senha funciona. Na versão final, você recebe um link para
              criar outra.
            </p>
          )}
        </form>
        <details className="en-teste">
          <summary>Acessos de demonstração</summary>
          <div>
            {TESTE.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setQuem(t);
                  setSenha("demonstracao");
                  setErro("");
                }}
              >
                {t}
              </button>
            ))}
          </div>
        </details>
      </main>
    </div>
  );
}
