import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { casaDe, getUser, login, type User } from "@/lib/auth";
import { ApiError } from "@/lib/api/http";
import { entrar, esqueciSenha } from "@/lib/api/sessao";
import { LOJA } from "@/lib/loja";
import { Marca } from "@/components/marca";
import entrada from "@/assets/app/entrada.webp";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Entrar | SS Telemática" },
      { name: "description", content: "Acesse o app da SS Telemática." },
    ],
  }),
  component: LoginPage,
});

/* Demonstração: entra sem senha e só vê dados de exemplo. */
const DEMO: [string, User][] = [
  ["Equipe SS", { role: "gestor", name: "Douglas Morais", ss: true }],
  ["Gestor", { role: "gestor", name: "Ana Ribeiro", client: "piloto" }],
  ["Motorista", { role: "motorista", name: "João Silva", client: "piloto", driverId: "SS-1038" }],
];
const texto = (e: unknown) => (e instanceof Error ? e.message : "Não foi possível entrar.");

function LoginPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [quem, setQuem] = useState("");
  const [senha, setSenha] = useState("");
  const [ver, setVer] = useState(false);
  const [continuar, setContinuar] = useState(LOJA);
  const [erro, setErro] = useState("");
  const [nota, setNota] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light";
    const u = getUser();
    if (u) navigate({ to: casaDe(u) });
    const aviso = sessionStorage.getItem("ss-aviso");
    if (aviso) {
      setNota(aviso);
      sessionStorage.removeItem("ss-aviso");
    }
  }, [navigate]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    // só tira a pontuação de um CPF inteiro; qualquer outro usuário vai como foi escrito
    const cpf = /^(\d{3}\.\d{3}\.\d{3}-\d{2}|\d{11})$/.test(quem.trim())
      ? quem.replace(/\D/g, "")
      : "";
    setBusy(true);
    setErro("");
    setNota("");
    try {
      const u = await entrar(cpf || quem.trim(), senha, continuar);
      qc.clear();
      void navigate({ to: casaDe(u) });
    } catch (err) {
      // a plataforma procura só pelo usuário; há quem tenha o próprio e-mail como usuário
      const dica = cpf
        ? " O acesso do motorista pelo CPF ainda não foi liberado."
        : quem.includes("@") && err instanceof ApiError && err.status === 401
          ? " Entre com o seu usuário do sistema, que pode ser diferente do e-mail."
          : "";
      setErro(texto(err) + dica);
      setBusy(false);
    }
  };
  const recuperar = async () => {
    setErro("");
    if (!/^[^@\s]+@[^@\s]+$/.test(quem.trim())) {
      setNota("Escreva seu e-mail no campo Usuário e toque de novo.");
      return;
    }
    try {
      await esqueciSenha(quem.trim());
      setNota("Se o e-mail estiver cadastrado, você recebe um link para criar outra senha.");
    } catch (err) {
      setErro(texto(err));
    }
  };

  return (
    <div className="cockpit en" data-mode="light">
      <div className="en-foto">
        <img src={entrada} alt="" />
        <div>
          <p className="ck-brand">
            <Marca size={40} />
          </p>
          <p className="en-frase">
            Não entregamos dados.
            <br />
            <em>Entregamos decisão.</em>
          </p>
        </div>
      </div>
      <main className="en-folha">
        <form className="en-form" onSubmit={(e) => void enviar(e)}>
          <h1>Acesse sua operação</h1>
          <label className="en-campo">
            <span>Usuário</span>
            <span className="en-in">
              <input
                value={quem}
                onChange={(e) => {
                  setQuem(e.target.value);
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
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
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
          <label className="en-lembrar">
            <input
              type="checkbox"
              checked={continuar}
              onChange={(e) => setContinuar(e.target.checked)}
            />
            Continuar conectado neste aparelho
          </label>
          <button type="submit" className="en-go" disabled={busy || !quem.trim() || !senha}>
            {busy ? "Entrando…" : "Entrar"}
            {!busy && <ArrowRight size={19} />}
          </button>
          <button type="button" className="en-link" onClick={() => void recuperar()}>
            Esqueci minha senha
          </button>
          {nota && (
            <p className="en-nota" role="status">
              {nota}
            </p>
          )}
        </form>
        {!LOJA && (
          <details className="en-teste">
            <summary>Ver demonstração, com dados de exemplo</summary>
            <div>
              {DEMO.map(([nome, u]) => (
                <button
                  key={nome}
                  type="button"
                  onClick={() => {
                    login(u);
                    void navigate({ to: casaDe(u) });
                  }}
                >
                  {nome}
                </button>
              ))}
            </div>
          </details>
        )}
      </main>
    </div>
  );
}
