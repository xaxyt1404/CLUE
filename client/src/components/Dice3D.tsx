import { useMemo } from 'react';
import '../styles/Dice3D.css';

interface Dice3DProps {
  value: number | null;
  rolling: boolean;
  intrigueOnOne?: boolean;
  size?: 'sm' | 'md';
  dieIndex?: 0 | 1;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8]
};

// Rotación exacta (en grados) para dejar cada cara mirando de frente al usuario
const FACE_FINAL_ANGLES: Record<number, { x: number; y: number }> = {
  1: { x: 0, y: 0 },
  2: { x: 0, y: -90 },
  3: { x: -90, y: 0 },
  4: { x: 90, y: 0 },
  5: { x: 0, y: 90 },
  6: { x: 0, y: 180 }
};

function DieFace({
  face,
  intrigueOnOne
}: {
  face: number;
  intrigueOnOne?: boolean;
}) {
  if (face === 1 && intrigueOnOne) {
    return (
      <div className={`die3d-face die3d-face--${face} die3d-face--intrigue`}>
        <span className="die3d-intrigue-mark">?</span>
      </div>
    );
  }

  const pips = PIP_POSITIONS[face] ?? [];

  return (
    <div className={`die3d-face die3d-face--${face}`}>
      {Array.from({ length: 9 }, (_, idx) => (
        <span
          key={idx}
          className={`die3d-pip ${pips.includes(idx) ? 'die3d-pip--visible' : ''}`}
        />
      ))}
    </div>
  );
}

export function Dice3D({
  value,
  rolling,
  intrigueOnOne = false,
  size = 'sm',
  dieIndex = 0
}: Dice3DProps) {
  const activeFace = value ?? 1;

  // Calcula la rotación acumulada exacta para que el giro de 2s aterrice
  // suavemente sobre la cara ganadora (estilo rotación continua del video)
  const cubeTransform = useMemo(() => {
    if (value === null && !rolling) {
      return dieIndex === 0
        ? 'rotateX(-24deg) rotateY(32deg) rotateZ(-8deg)'
        : 'rotateX(-28deg) rotateY(-34deg) rotateZ(10deg)';
    }

    const target = FACE_FINAL_ANGLES[activeFace] ?? FACE_FINAL_ANGLES[1];

    if (rolling) {
      // 3 vueltas completas en X y 3 en Y (con signo opuesto en el segundo dado)
      // aterrizando exactamente en el ángulo de la cara ganadora
      const turnsX = dieIndex === 0 ? 1080 : -1080;
      const turnsY = dieIndex === 0 ? 1080 : -1080;
      return `rotateX(${turnsX + target.x}deg) rotateY(${turnsY + target.y}deg) rotateZ(0deg)`;
    }

    const settledTurnsX = dieIndex === 0 ? 1080 : -1080;
    const settledTurnsY = dieIndex === 0 ? 1080 : -1080;
    return `rotateX(${settledTurnsX + target.x}deg) rotateY(${settledTurnsY + target.y}deg) rotateZ(0deg)`;
  }, [value, rolling, activeFace, dieIndex]);

  return (
    <div className={`die3d-scene die3d-scene--${size}`}>
      <div
        className={`die3d-cube ${rolling ? 'die3d-cube--rolling' : ''} ${value === null && !rolling ? 'die3d-cube--idle' : ''
          }`}
        style={{ transform: cubeTransform }}
      >
        {[1, 2, 3, 4, 5, 6].map((face) => (
          <DieFace key={face} face={face} intrigueOnOne={intrigueOnOne} />
        ))}
      </div>
    </div>
  );
}