import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { Maximize } from "lucide-react";
import "leaflet/dist/leaflet.css";

/* Mapa real com Leaflet + OpenStreetMap, a mesma base da plataforma web.
 * O Leaflet só existe no navegador: por isso é carregado dentro do efeito, nunca no servidor. */
export type MapPin = {
  id: string;
  /** o que aparece no mapa; sem ele, o id */
  name?: string;
  at: [number, number];
  trail?: [number, number][];
  color: string;
  text: string;
  label: string;
};

/* O rótulo entra como HTML no marcador: placa e descrição vêm do cadastro e precisam de escape. */
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function LiveMap({
  pins,
  sel,
  focus,
  onSelect,
}: {
  pins: MapPin[];
  sel: string;
  /** abre já no veículo escolhido, em vez de mostrar a frota toda */
  focus: boolean;
  onSelect: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const lib = useRef<typeof Leaflet | null>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const [ready, setReady] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const pinsRef = useRef(pins);
  const selectRef = useRef(onSelect);
  const alvo = useRef(focus ? "" : sel); // último veículo já enquadrado
  useEffect(() => {
    pinsRef.current = pins;
    selectRef.current = onSelect;
  });

  const verTodos = () => {
    const L = lib.current;
    const pts = pinsRef.current.map((p) => p.at);
    if (!L || !map.current || pts.length === 0) return;
    map.current.fitBounds(L.latLngBounds(pts), {
      paddingTopLeft: [40, 130],
      paddingBottomRight: [40, 50],
      maxZoom: 14,
    });
  };

  useEffect(() => {
    let vivo = true;
    import("leaflet")
      .then((m) => {
        if (!vivo || !box.current) return;
        const L = m.default ?? m;
        lib.current = L;
        const mp = L.map(box.current, { zoomControl: false }).setView([-23.4, -46.8], 9);
        mp.attributionControl.setPrefix(false);
        let ok = false;
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution:
            '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
        })
          .on("tileload", () => {
            ok = true;
            setFalhou(false);
          })
          .on("tileerror", () => {
            if (!ok) setFalhou(true);
          })
          .addTo(mp);
        layer.current = L.layerGroup().addTo(mp);
        map.current = mp;
        verTodos();
        setReady(true);
      })
      .catch(() => vivo && setFalhou(true));
    return () => {
      vivo = false;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  /* marcadores e trajeto do veículo escolhido */
  const chave = JSON.stringify(pins.map((p) => [p.id, p.color, p.text, p.at, p.trail?.length]));
  useEffect(() => {
    const L = lib.current;
    const g = layer.current;
    if (!ready || !L || !g) return;
    g.clearLayers();
    for (const p of pinsRef.current) {
      const on = p.id === sel;
      if (on && p.trail) {
        L.polyline(p.trail, { color: "#fff", weight: 8, opacity: 0.9, interactive: false }).addTo(
          g,
        );
        L.polyline(p.trail, { color: "#2651A6", weight: 4, interactive: false }).addTo(g);
      }
      L.marker(p.at, {
        icon: L.divIcon({
          className: "",
          iconSize: [44, 44],
          iconAnchor: [22, 22],
          html: `<span class="lm-pin${on ? " on" : ""}" style="--c:${p.color}"><b>${p.text}</b>${on ? `<em>${esc(p.name ?? p.id)}</em>` : ""}</span>`,
        }),
        title: p.label,
        alt: p.label,
        zIndexOffset: on ? 1000 : 0,
      })
        .on("click", () => selectRef.current(p.id))
        .addTo(g);
    }
  }, [ready, sel, chave]);

  /* escolher um veículo leva o mapa até ele */
  useEffect(() => {
    const L = lib.current;
    if (!ready || !L || !map.current || alvo.current === sel) return;
    const p = pinsRef.current.find((x) => x.id === sel);
    if (!p) return;
    alvo.current = sel;
    map.current.fitBounds(L.latLngBounds(p.trail ?? [p.at]), {
      paddingTopLeft: [40, 140],
      paddingBottomRight: [40, 60],
      maxZoom: 15,
    });
  }, [ready, sel, chave]);

  return (
    <>
      <div className="ck-map" ref={box} role="region" aria-label="Mapa dos veículos" />
      {falhou && (
        <p className="lm-erro" role="status">
          O mapa não carregou. Confira a internet; a lista em Frota continua disponível.
        </p>
      )}
      <div className="ck-zoom">
        <button onClick={() => map.current?.zoomIn()} aria-label="Aproximar">
          +
        </button>
        <button onClick={() => map.current?.zoomOut()} aria-label="Afastar">
          −
        </button>
        <button onClick={verTodos} aria-label="Ver todos os veículos">
          <Maximize size={17} style={{ margin: "0 auto" }} />
        </button>
      </div>
    </>
  );
}
