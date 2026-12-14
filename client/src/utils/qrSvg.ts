// Generador compacto de Código QR (Byte mode, ECC Level L, Versiones 1 a 4)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsCompute(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data);
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Capacidades ECC-L para versiones 1..4: [version, size, dataBytes, ecBytes]
const VERSIONS: [number, number, number, number][] = [
  [1, 21, 19, 7],
  [2, 25, 34, 10],
  [3, 29, 55, 15],
  [4, 33, 80, 20]
];

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  const spec = VERSIONS.find(([, , cap]) => bytes.length + 2 <= cap) ?? VERSIONS[3];
  const [version, size, dataCap, ecCount] = spec;

  // Empaquetado de bits (Modo Byte 0100 + longitud 8 bits)
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4);
  pushBits(Math.min(bytes.length, dataCap - 2), 8);
  for (let i = 0; i < Math.min(bytes.length, dataCap - 2); i++) {
    pushBits(bytes[i], 8);
  }
  pushBits(0, Math.min(4, dataCap * 8 - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataWords = new Uint8Array(dataCap);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    dataWords[i] = b;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < dataCap; i++, p++) {
    dataWords[i] = padBytes[p % 2];
  }

  const ecWords = rsCompute(dataWords, ecCount);
  const fullCodewords = new Uint8Array(dataCap + ecCount);
  fullCodewords.set(dataWords);
  fullCodewords.set(ecWords, dataCap);

  const grid: (boolean | null)[][] = Array.from({ length: size }, () =>
    Array<boolean | null>(size).fill(null)
  );
  const reserved: boolean[][] = Array.from({ length: size }, () =>
    Array<boolean>(size).fill(false)
  );

  const setModule = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = val;
      reserved[r][c] = true;
    }
  };

  // Patrones de búsqueda (Finder patterns + separadores)
  const placeFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        setModule(row + r, col + c, inOuter && (inCore || onBorder));
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  // Patrón de alineación (Versiones 2, 3, 4)
  if (version >= 2) {
    const center = size - 7;
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const val = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
        setModule(center + r, center + c, val);
      }
    }
  }

  // Patrones de temporización (Timing)
  for (let i = 8; i < size - 8; i++) {
    setModule(6, i, i % 2 === 0);
    setModule(i, 6, i % 2 === 0);
  }

  // Módulo oscuro fijo y reserva de información de formato
  setModule(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = true;
      reserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = true;
    reserved[size - 1 - i][8] = true;
  }

  // Inserción de bits en zigzag con máscara 0 ((row + col) % 2 === 0)
  let bitIdx = 0;
  const totalBits = fullCodewords.length * 8;
  let upward = true;

  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!reserved[r][c]) {
          let bit = false;
          if (bitIdx < totalBits) {
            const byte = fullCodewords[bitIdx >> 3];
            bit = ((byte >> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          const mask = (r + c) % 2 === 0;
          grid[r][c] = bit !== mask;
        }
      }
    }
    upward = !upward;
  }

  // Bits de formato para ECC-L (01) + Máscara 0 (000) -> 111011111000100
  const formatBits = 0b111011111000100;
  const fmt = (i: number) => ((formatBits >> i) & 1) === 1;

  for (let i = 0; i <= 5; i++) grid[8][i] = fmt(14 - i);
  grid[8][7] = fmt(8);
  grid[8][8] = fmt(7);
  grid[7][8] = fmt(6);
  for (let i = 0; i <= 5; i++) grid[5 - i][8] = fmt(5 - i);

  for (let i = 0; i <= 7; i++) grid[size - 1 - i][8] = fmt(14 - i);
  for (let i = 0; i <= 7; i++) grid[8][size - 8 + i] = fmt(7 - i);

  return grid.map((row) => row.map((cell) => Boolean(cell)));
}