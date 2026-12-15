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
        <svg
          viewBox="0 0 64 64"
          className="die3d-intrigue-svg"
          aria-label="Intriga"
        >
          <path d="M21 23c1.5-6.5 7.5-10.5 14.5-10 7.2.5 12.2 5.4 11.8 11.6-.4 5.4-4.2 8.4-8.8 11.2-3.4 2-5.1 4.1-5.3 7.4h-6.6c-.2-4.8 1.9-8.3 6.3-11.1 3.7-2.4 6.2-4.4 6.4-7.8.2-3.1-2.1-5.5-5.6-5.7-3.4-.2-6.1 1.7-7 5.2L21 23z" />
          <polygon points="26,51 35,48 33,55 24,57" />
        </svg>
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

  const cubeTransform = useMemo(() => {
    if (value === null && !rolling) {
      return dieIndex === 0
        ? 'rotateX(-22deg) rotateY(30deg) rotateZ(-4deg)'
        : 'rotateX(-25deg) rotateY(-32deg) rotateZ(5deg)';
    }

    const target = FACE_FINAL_ANGLES[activeFace] ?? FACE_FINAL_ANGLES[1];
    const turnsX = dieIndex === 0 ? 1080 : -1080;
    const turnsY = dieIndex === 0 ? 1080 : -1080;

    return `rotateX(${turnsX + target.x}deg) rotateY(${turnsY + target.y}deg) rotateZ(0deg)`;
  }, [value, rolling, activeFace, dieIndex]);

  return (
    <div className={`die3d-scene die3d-scene--${size}`}>
      <div
        className={`die3d-cube ${rolling ? 'die3d-cube--rolling' : ''}`}
        style={{ transform: cubeTransform }}
      >
        {[1, 2, 3, 4, 5, 6].map((face) => (
          <DieFace key={face} face={face} intrigueOnOne={intrigueOnOne} />
        ))}
      </div>
    </div>
  );
}