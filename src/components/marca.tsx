import orbe from "@/assets/ss-orb.webp";

/* Marca da SS igual à do sistema web (shared/ui/ss-brand-orb.tsx): a esfera parada e o anel girando em volta. */
const AZUL = [
  [58, 200],
  [216, 302],
];
const VERDE = [
  [308, 326],
  [346, 374],
  [34, 52],
];
function arco([de = 0, ate = 0]: number[]) {
  const p = (g: number) =>
    `${(100 + 86 * Math.cos((g * Math.PI) / 180)).toFixed(1)} ${(100 + 86 * Math.sin((g * Math.PI) / 180)).toFixed(1)}`;
  return `M${p(de)}A86 86 0 0 1 ${p(ate)}`;
}

export function Orbe({ size }: { size: number }) {
  return (
    <span className="orbe" aria-hidden="true" style={{ width: size, height: size }}>
      <svg viewBox="0 0 200 200" fill="none" strokeWidth="13" strokeLinecap="round">
        {AZUL.map((a) => (
          <path key={a[0]} d={arco(a)} stroke="#4c8fdc" />
        ))}
        {VERDE.map((a) => (
          <path key={a[0]} d={arco(a)} stroke="#7fbf50" />
        ))}
      </svg>
      <img src={orbe} alt="" />
    </span>
  );
}

export function Marca({ size = 34 }: { size?: number }) {
  return (
    <>
      <Orbe size={size} />
      Telemática
    </>
  );
}
