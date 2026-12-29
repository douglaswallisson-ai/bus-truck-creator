import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronRight, LogOut, Search } from "lucide-react";
import { casaDe, getUser, loadJSON, logout, saveJSON, setClient, type User } from "@/lib/auth";
import { listarClientes, sair } from "@/lib/api/sessao";
import { CLIENTS, clientById, monogram, total, type Client } from "@/lib/clients";
import { resetShared } from "@/components/telemetry";
import { daPlataforma } from "@/lib/loja";
import logo from "@/assets/ss-logo-oficial.png";
import carga from "@/assets/app/carga.webp";
import fretamento from "@/assets/app/fretamento.webp";
import urbano from "@/assets/app/urbano.webp";

export const Route = createFileRoute("/clientes")({
  head: () => ({ meta: [{ title: "Escolher cliente | SS Telemática" }] }),
  component: ClientesPage,
});

const LAST = "ss-last-client";
const semAcento = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const FOTO = { carga, fretamento, urbano };

function Resumo({ c }: { c: Client }) {
  return (
    <>
      <small>
        {c.seg}, {total(c)} veículos
      </small>
      {c.crit > 0 && (
        <small className="crit">
          {c.crit} {c.crit === 1 ? "alerta crítico" : "alertas críticos"}
        </small>
      )}
    </>
  );
}

function ClientesPage() {
  const [api, setApi] = useState<boolean | null>(null);
  useEffect(() => setApi(getUser()?.api === true), []);
  return api === null ? null : api ? <ClientesReais /> : <ClientesDemo />;
}

/* Lista de clientes liberados para o usuário no core (GET /groups/). */
function ClientesReais() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [user] = useState(getUser);
  const [q, setQ] = useState("");
  const lista = useQuery({
    queryKey: ["clientes"],
    queryFn: ({ signal }) => listarClientes(signal),
    staleTime: 5 * 60_000,
  });
  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light";
  }, []);
  if (!user) return null;
  const busca = semAcento(q.trim());
  const achados = (lista.data ?? [])
    .filter((g) => semAcento(`${g.name} ${g.corporate_name ?? ""}`).includes(busca))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return (
    <div className="cockpit cl" data-mode="light">
      <div className="cl-in">
        <header className="cl-top">
          <img src={logo} alt="SS Telemática" width={366} height={113} />
          <button
            className="cl-out"
            onClick={() => {
              sair();
              qc.clear();
              void navigate({ to: "/login" });
            }}
          >
            <LogOut size={17} /> Sair
          </button>
        </header>
        <main>
          <h1>Olá, {user.name.split(" ")[0]}. Escolha o cliente</h1>
          <label className="cl-busca">
            <Search size={20} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar cliente"
              aria-label="Buscar cliente"
            />
          </label>
          <div className="cl-cols uma">
            <section className="cl-lista">
              {achados.map((g) => (
                <button
                  key={g.id}
                  className="cl-linha"
                  onClick={() => {
                    setClient(String(g.id), g.name);
                    void navigate({ to: "/" });
                  }}
                >
                  {g.logo_url ? (
                    <img className="cl-logo" src={daPlataforma(g.logo_url)} alt="" loading="lazy" />
                  ) : (
                    <span className="cl-mono">{monogram(g.name)}</span>
                  )}
                  <span>
                    <strong>{g.name}</strong>
                    {g.corporate_name && <small>{g.corporate_name}</small>}
                  </span>
                  <ChevronRight size={20} />
                </button>
              ))}
              {lista.isPending && <p className="ck-empty">Carregando clientes…</p>}
              {lista.isError && (
                <p className="ck-empty" role="alert">
                  {lista.error.message}{" "}
                  <button className="ck-chip" onClick={() => void lista.refetch()}>
                    Tentar de novo
                  </button>
                </p>
              )}
              {lista.data && achados.length === 0 && (
                <p className="ck-empty">Nenhum cliente encontrado. Tente outro nome.</p>
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

function ClientesDemo() {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [last, setLast] = useState<Client | undefined>();
  const [q, setQ] = useState("");
  const [opening, setOpening] = useState<Client | null>(null);

  useEffect(() => {
    document.documentElement.dataset["ckMode"] = "light";
    const u = getUser();
    if (!u) navigate({ to: "/login" });
    else if (!u.ss) navigate({ to: casaDe(u) });
    else {
      setUser(u);
      setLast(clientById(loadJSON<string>(LAST, "")));
    }
  }, [navigate]);

  if (!user) return null;

  const abrir = (c: Client) => {
    if (opening) return;
    setOpening(c);
    resetShared(); // nada do cliente anterior atravessa a troca
    setClient(c.id);
    saveJSON(LAST, c.id);
    setTimeout(() => navigate({ to: "/" }), 650);
  };

  const destaque = q.trim() ? undefined : last;
  const lista = CLIENTS.filter(
    (c) => c !== destaque && semAcento(`${c.name} ${c.seg}`).includes(semAcento(q.trim())),
  );

  return (
    <div className="cockpit cl" data-mode="light">
      <div className="cl-in">
        <header className="cl-top">
          <img src={logo} alt="SS Telemática" width={366} height={113} />
          <button
            className="cl-out"
            onClick={() => {
              logout();
              resetShared();
              navigate({ to: "/login" });
            }}
          >
            <LogOut size={17} /> Sair
          </button>
        </header>

        <main>
          <h1>Olá, {user.name.split(" ")[0]}. Escolha o cliente</h1>
          <label className="cl-busca">
            <Search size={20} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar cliente"
              aria-label="Buscar cliente"
            />
          </label>

          <div className={destaque ? "cl-cols" : "cl-cols uma"}>
            {destaque && (
              <button className="cl-destaque" onClick={() => abrir(destaque)}>
                <img src={FOTO[destaque.foto]} alt="" />
                <span className="cl-destaque-t">
                  <span>
                    <small>Último acesso</small>
                    <strong>{destaque.name}</strong>
                    <Resumo c={destaque} />
                  </span>
                  <span className="cl-seta">
                    <ArrowRight size={22} />
                  </span>
                </span>
              </button>
            )}
            <section className="cl-lista">
              {destaque && <h2>Outros clientes</h2>}
              {lista.map((c) => (
                <button key={c.id} className="cl-linha" onClick={() => abrir(c)}>
                  <img src={FOTO[c.foto]} alt="" />
                  <span>
                    <strong>{c.name}</strong>
                    <Resumo c={c} />
                  </span>
                  <ChevronRight size={20} />
                </button>
              ))}
              {lista.length === 0 && (
                <p className="ck-empty">Nenhum cliente encontrado. Tente outro nome.</p>
              )}
            </section>
          </div>
          <footer className="ck-foot">Clientes e números de exemplo.</footer>
        </main>
      </div>

      {opening && (
        <div className="cl-opening" role="status">
          <img src={FOTO[opening.foto]} alt="" />
          <div>
            <strong>{opening.name}</strong>
            <small>Abrindo a operação…</small>
          </div>
        </div>
      )}
    </div>
  );
}
