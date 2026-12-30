import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import {
  ArrowUp,
  ChevronLeft,
  Coffee,
  CornerUpLeft,
  CornerUpRight,
  Fuel,
  Gauge,
  LocateFixed,
  MapPin,
  Navigation,
  ShieldAlert,
  Square,
  Ticket,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import "leaflet/dist/leaflet.css";
import { Beta } from "@/components/beta";
import { ROTAS, type ItemRotograma, type Manobra, type Rota } from "./rotas";

/* Rota do motorista: mapa que o acompanha, próxima manobra, pontos em ordem e rotograma (Beta).
 * Perto da rota usa o GPS do aparelho; longe dela ou sem permissão, simula a viagem de exemplo. */

type Pos = [number, number];
const RAIO_KM = 2; // mais longe que isto da rota de exemplo, a viagem é simulada
const FORA_KM = 0.3;
const AVISO_KM = 1;
const TIQUE_MS = 250;
const SIMULA_S = 150; // a rota inteira simulada leva isto

const TIPO: Record<ItemRotograma["tipo"], { nome: string; cor: string; icon: LucideIcon }> = {
  area_risco: { nome: "Área de risco", cor: "#c0392b", icon: ShieldAlert },
  critico: { nome: "Ponto crítico", cor: "#c0392b", icon: TriangleAlert },
  atencao: { nome: "Atenção", cor: "#b5590c", icon: TriangleAlert },
  velocidade: { nome: "Velocidade", cor: "#b5590c", icon: Gauge },
  apoio: { nome: "Apoio", cor: "#3c4b64", icon: Fuel },
  pedagio: { nome: "Pedágio", cor: "#3c4b64", icon: Ticket },
  pausa: { nome: "Pausa", cor: "#3c4b64", icon: Coffee },
};
const SETA: Record<Manobra[1], LucideIcon> = {
  dir: CornerUpRight,
  esq: CornerUpLeft,
  reto: ArrowUp,
  ponto: MapPin,
};

const km = (v: number) =>
  v < 1
    ? `${Math.max(10, Math.round(v * 100) * 10)} m`
    : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
const RAD = Math.PI / 180;
/** Distância em km num plano local: basta para trechos curtos. */
const plano = (a: Pos, b: Pos): Pos => [
  (b[1] - a[1]) * 111.32 * Math.cos(a[0] * RAD),
  (b[0] - a[0]) * 111.32,
];

/** Quilômetro de cada vértice, ajustado ao tamanho real da rota. */
function regua(r: Rota) {
  const ac = [0];
  r.linha.forEach((p, i) => {
    if (i) ac.push(ac[i - 1]! + Math.hypot(...plano(r.linha[i - 1]!, p)));
  });
  const f = r.km / ac[ac.length - 1]!;
  return ac.map((v) => v * f);
}
function noKm(r: Rota, ac: number[], alvo: number): Pos {
  const i = Math.max(
    1,
    ac.findIndex((v) => v >= alvo),
  );
  const a = r.linha[i - 1]!;
  const b = r.linha[i]!;
  const t = Math.min(1, Math.max(0, (alvo - ac[i - 1]!) / (ac[i]! - ac[i - 1]! || 1)));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
/** Ponto da rota mais perto da posição do GPS. */
function projeta(r: Rota, ac: number[], p: Pos) {
  let melhor = { km: 0, dist: Infinity };
  for (let i = 1; i < r.linha.length; i++) {
    const a = r.linha[i - 1]!;
    const [bx, by] = plano(a, r.linha[i]!);
    const [px, py] = plano(a, p);
    const t = Math.min(1, Math.max(0, (px * bx + py * by) / (bx * bx + by * by || 1)));
    const dist = Math.hypot(px - bx * t, py - by * t);
    if (dist < melhor.dist) melhor = { km: ac[i - 1]! + (ac[i]! - ac[i - 1]!) * t, dist };
  }
  return melhor;
}

function Mapa({
  r,
  pos,
  seguir,
  soltar,
}: {
  r: Rota;
  pos: Pos;
  seguir: boolean;
  soltar: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapa = useRef<Leaflet.Map | null>(null);
  const eu = useRef<Leaflet.Marker | null>(null);
  const inicio = useRef(pos);
  const solta = useRef(soltar);
  const [pronto, setPronto] = useState(false);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => {
    solta.current = soltar;
  });

  useEffect(() => {
    let vivo = true;
    import("leaflet")
      .then((m) => {
        if (!vivo || !box.current) return;
        const L = m.default ?? m;
        const mp = L.map(box.current, { zoomControl: false });
        mp.attributionControl.setPrefix(false);
        mp.fitBounds(L.latLngBounds(r.linha), {
          paddingTopLeft: [30, 30],
          paddingBottomRight: [30, 30],
        });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
        }).addTo(mp);
        const linha = (color: string, weight: number) =>
          L.polyline(r.linha, { color, weight, interactive: false }).addTo(mp);
        linha("#fff", 10);
        linha("#478229", 6);
        const marca = (at: Pos, html: string, titulo: string, tam: number) =>
          L.marker(at, {
            icon: L.divIcon({ className: "", iconSize: [tam, tam], html }),
            title: titulo,
            alt: titulo,
          }).addTo(mp);
        r.itens.forEach((i) =>
          marca(
            i.at,
            `<span class="rt-av" style="--c:${TIPO[i.tipo].cor}"></span>`,
            i.titulo,
            18,
          ).bindTooltip(i.titulo),
        );
        r.pontos.forEach((p, i) =>
          marca(p.at, `<span class="rt-pt">${i + 1}</span>`, p.nome, 28).bindTooltip(p.nome),
        );
        eu.current = marca(inicio.current, '<span class="rt-eu"></span>', "Você", 26);
        eu.current.setZIndexOffset(1000);
        mp.on("dragstart", () => solta.current());
        mapa.current = mp;
        setPronto(true);
      })
      .catch(() => vivo && setFalhou(true));
    return () => {
      vivo = false;
      mapa.current?.remove();
      mapa.current = null;
    };
  }, [r]);

  useEffect(() => {
    if (!pronto) return;
    eu.current?.setLatLng(pos);
    const mp = mapa.current;
    if (seguir && mp) mp.setView(pos, Math.max(mp.getZoom(), 15), { animate: false });
  }, [pronto, pos, seguir]);

  return (
    <>
      <div className="ck-map" ref={box} role="region" aria-label="Mapa da sua rota" />
      {falhou && (
        <p className="lm-erro" role="status">
          O mapa não carregou. Os pontos e o rotograma continuam abaixo.
        </p>
      )}
    </>
  );
}

export function RotaScreen({ id }: { id: string }) {
  const r = ROTAS[id] ?? ROTAS["jundiai-campinas"]!;
  const ac = useMemo(() => regua(r), [r]);
  const [modo, setModo] = useState<"parado" | "buscando" | "gps" | "exemplo">("parado");
  const [feito, setFeito] = useState(0);
  const [gps, setGps] = useState<{ at: Pos; fora: boolean } | null>(null);
  const [seguir, setSeguir] = useState(false);
  const [aba, setAba] = useState<"pontos" | "rotograma">("pontos");
  const guiando = modo === "gps" || modo === "exemplo";
  const vigia = useRef<number | null>(null);

  const largarGps = () => {
    if (vigia.current != null) navigator.geolocation.clearWatch(vigia.current);
    vigia.current = null;
  };
  useEffect(() => largarGps, []);

  const iniciar = () => {
    const simular = () => {
      largarGps();
      setGps(null);
      setModo("exemplo");
    };
    setFeito(0);
    setSeguir(true);
    if (!("geolocation" in navigator)) return simular();
    setModo("buscando");
    let achou = false;
    vigia.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const at: Pos = [coords.latitude, coords.longitude];
        const p = projeta(r, ac, at);
        if (!achou && p.dist > RAIO_KM) return simular();
        achou = true;
        setModo("gps");
        setGps({ at, fora: p.dist > FORA_KM });
        if (p.dist <= FORA_KM) setFeito(p.km);
      },
      () => !achou && simular(),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 2000 },
    );
  };
  const parar = () => {
    largarGps();
    setGps(null);
    setModo("parado");
    setSeguir(false);
    setFeito(0);
  };

  useEffect(() => {
    if (modo !== "exemplo") return;
    const passo = (r.km * TIQUE_MS) / 1000 / SIMULA_S;
    const t = setInterval(() => setFeito((v) => Math.min(r.km, v + passo)), TIQUE_MS);
    return () => clearInterval(t);
  }, [modo, r]);

  const pos = useMemo(() => gps?.at ?? noKm(r, ac, feito), [gps, r, ac, feito]);
  const chegou = guiando && feito >= r.km - 0.05;
  const manobra = r.manobras.find((m) => m[0] > feito + 0.01) ?? r.manobras[r.manobras.length - 1]!;
  const Seta = SETA[manobra[1]];
  const aviso = guiando
    ? r.itens.find((i) => i.km >= feito && i.km - feito <= AVISO_KM)
    : undefined;
  const proximo = r.pontos.findIndex((p) => p.km > feito + 0.05);

  return (
    <div className="cockpit rt" data-mode="light">
      <header className="ck-panel-h">
        <Link to="/motorista" className="ck-hb" aria-label="Voltar">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <h2>
            {r.nome} <Beta />
          </h2>
          <small>
            {r.pontos.length} pontos · {km(r.km)} · chegada {r.pontos[r.pontos.length - 1]!.hora}
          </small>
        </div>
      </header>

      <div className="rt-mapa">
        <Mapa key={id} r={r} pos={pos} seguir={seguir} soltar={() => setSeguir(false)} />
        {guiando && (
          <div className="rt-topo">
            <div className="rt-man">
              <Seta size={30} />
              <div>
                <b>
                  {chegou
                    ? "Você chegou"
                    : gps?.fora
                      ? "Fora da rota"
                      : `Em ${km(manobra[0] - feito)}`}
                </b>
                <span>{gps?.fora ? "Volte ao caminho verde do mapa." : manobra[2]}</span>
              </div>
            </div>
            {aviso && (
              <p className="rt-alerta" role="alert" style={{ background: TIPO[aviso.tipo].cor }}>
                <TriangleAlert size={16} /> {aviso.titulo} em {km(aviso.km - feito)}
              </p>
            )}
          </div>
        )}
        {guiando && !seguir && (
          <button className="rt-centro" onClick={() => setSeguir(true)}>
            <LocateFixed size={17} /> Centralizar
          </button>
        )}
      </div>

      <section className="rt-folha">
        {guiando ? (
          <div className="rt-acao">
            <div>
              <strong>Faltam {km(Math.max(0, r.km - feito))}</strong>
              <small>
                {modo === "exemplo" ? "Simulação: você não está nesta rota" : "Usando o seu GPS"}
              </small>
            </div>
            <button className="ck-btn ghost sm" onClick={parar}>
              <Square size={14} /> Encerrar
            </button>
          </div>
        ) : (
          <button className="ck-btn" onClick={iniciar} disabled={modo === "buscando"}>
            <Navigation size={17} />{" "}
            {modo === "buscando" ? "Procurando o seu GPS…" : "Iniciar rota"}
          </button>
        )}
        <div className="ck-chips" role="group" aria-label="O que mostrar">
          <button
            className="ck-chip"
            aria-pressed={aba === "pontos"}
            onClick={() => setAba("pontos")}
          >
            Pontos <span className="ck-num">{r.pontos.length}</span>
          </button>
          <button
            className="ck-chip"
            aria-pressed={aba === "rotograma"}
            onClick={() => setAba("rotograma")}
          >
            Rotograma <span className="ck-num">{r.itens.length}</span>
          </button>
        </div>
        <ol className="rt-lista">
          {aba === "pontos"
            ? r.pontos.map((p, i) => (
                <li
                  key={p.nome}
                  className={
                    guiando && p.km <= feito + 0.05
                      ? "feito"
                      : guiando && i === proximo
                        ? "agora"
                        : ""
                  }
                >
                  <span className="rt-pt">{i + 1}</span>
                  <div>
                    <strong>{p.nome}</strong>
                    <small>{p.detalhe}</small>
                  </div>
                  <b className="ck-num">{p.hora}</b>
                </li>
              ))
            : r.itens.map((i) => {
                const t = TIPO[i.tipo];
                return (
                  <li key={`${i.tipo}-${i.km}`} className={guiando && i.km < feito ? "feito" : ""}>
                    <span className="rt-ic" style={{ color: t.cor }}>
                      <t.icon size={18} />
                    </span>
                    <div>
                      <strong>{i.titulo}</strong>
                      <small>
                        {t.nome} · {i.detalhe}
                      </small>
                    </div>
                    <b className="ck-num">km {i.km.toLocaleString("pt-BR")}</b>
                  </li>
                );
              })}
        </ol>
        <p className="ck-note">
          Rota de exemplo: não use para dirigir. Limites, avisos e horários são inventados.
        </p>
      </section>
    </div>
  );
}
