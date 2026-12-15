import { useMemo } from 'react';
import '../styles/Dice3D.css';

interface Dice3DProps {
  value: number | null;
  rolling: boolean;
  intrigueOnOne?: boolean;
  size?: 'sm' | 'md';
  dieIndex?: 0 | 1;
  rollCount?: number;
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
          <path d="M18 22c1.2-8.2 7.8-13.5 16.4-13.2 8.9.3 15.2 5.8 14.7 13.8-.4 6.5-4.7 10.2-9.8 13.4-3.7 2.3-5.6 4.4-5.9 7.8h-7.8c-.2-5.6 2.3-9.5 7.4-12.7 4.2-2.7 6.8-4.9 7.1-8.6.3-3.8-2.5-6.7-6.8-6.9-4.2-.2-7.4 2.1-8.5 6.4L18 22z" />
          <path d="M25 51.5l11.5-3.2-2.2 7.6-10.5 2.4z" />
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
  dieIndex = 0,
  rollCount = 1
}: Dice3DProps) {
  const activeFace = value ?? 1;

  const cubeTransform = useMemo(() => {
    if (value === null && !rolling) {
      return dieIndex === 0
        ? 'rotateX(-24deg) rotateY(32deg) rotateZ(-8deg)'
        : 'rotateX(-28deg) rotateY(-34deg) rotateZ(10deg)';
    }

    const target = FACE_FINAL_ANGLES[activeFace] ?? FACE_FINAL_ANGLES[1];
    const cycle = Math.max(1, rollCount);
    const dir = dieIndex === 0 ? 1 : -1;
    const baseTurns = dir * 1080 * cycle;

    return `rotateX(${baseTurns + target.x}deg) rotateY(${baseTurns + target.y}deg) rotateZ(0deg)`;
  }, [value, rolling, activeFace, dieIndex, rollCount]);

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