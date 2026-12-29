/* Clientes de exemplo. Todos os nomes são inventados
 * e TODOS os números são demonstrativos. Na AWS a lista vem de GET /groups/. */
export type Client = {
  id: string;
  name: string;
  seg: string;
  foto: "carga" | "fretamento" | "urbano";
  mov: number;
  stop: number;
  off: number;
  crit: number;
  score: number;
  /** desloca prefixos e nomes da amostra, para um cliente nunca mostrar o veículo de outro */
  shift: number;
};

export const CLIENTS: Client[] = [
  {
    id: "piloto",
    name: "Cliente Piloto",
    seg: "Fretamento",
    foto: "fretamento",
    mov: 86,
    stop: 26,
    off: 16,
    crit: 2,
    score: 92,
    shift: 0,
  },
  {
    id: "horizonte",
    name: "Viação Horizonte",
    seg: "Ônibus urbano",
    foto: "urbano",
    mov: 142,
    stop: 31,
    off: 9,
    crit: 5,
    score: 84,
    shift: 1,
  },
  {
    id: "serra-azul",
    name: "Transportes Serra Azul",
    seg: "Carga rodoviária",
    foto: "carga",
    mov: 58,
    stop: 19,
    off: 4,
    crit: 0,
    score: 90,
    shift: 2,
  },
  {
    id: "litoral",
    name: "Expresso Litoral",
    seg: "Fretamento",
    foto: "fretamento",
    mov: 37,
    stop: 22,
    off: 3,
    crit: 1,
    score: 88,
    shift: 3,
  },
  {
    id: "rota-norte",
    name: "Rota Norte Cargas",
    seg: "Carga rodoviária",
    foto: "carga",
    mov: 64,
    stop: 12,
    off: 11,
    crit: 0,
    score: 81,
    shift: 4,
  },
  {
    id: "bela-vista",
    name: "Bela Vista Turismo",
    seg: "Turismo",
    foto: "fretamento",
    mov: 21,
    stop: 17,
    off: 2,
    crit: 0,
    score: 94,
    shift: 5,
  },
];

export const total = (c: Client) => c.mov + c.stop + c.off;
export const clientById = (id?: string) => CLIENTS.find((c) => c.id === id);
export const monogram = (name: string) =>
  name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
