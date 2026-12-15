/**
 * Convención de puertas (BoardDoor):
 *  - (x, y) es la casilla de PASILLO pegada a la habitación, desde donde se entra.
 *  - side es el lado de la HABITACIÓN donde está la puerta
 *    ('top' = la habitación queda debajo de la casilla, 'bottom' = encima,
 *     'left' = a la derecha de la casilla, 'right' = a la izquierda de la casilla).
 */
export interface BoardDoor {
  x: number;
  y: number;
  side: 'top' | 'bottom' | 'left' | 'right';
}

export interface BoardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BoardRoom {
  id: string;
  name: string;
  theme:
  | 'spa'
  | 'theater'
  | 'lounge'
  | 'observatory'
  | 'patio'
  | 'hall'
  | 'kitchen'
  | 'dining'
  | 'guest';
  x: number;
  y: number;
  w: number;
  h: number;
  rects: BoardRect[];
  polygon: [number, number][];
  doors: BoardDoor[];
  secretPassageTo?: string;
}

export interface BoardPool {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rects: BoardRect[];
  polygon: [number, number][];
  doors: BoardDoor[];
}

export interface BoardLayout {
  id: string;
  name: string;
  subtitle: string;
  poolLocation: string;
  cols: number;
  rows: number;
  rooms: BoardRoom[];
  pool: BoardPool;
  blockedTiles: { x: number; y: number }[];
  intrigueTiles: { x: number; y: number }[];
  startPositions: { charId: string; x: number; y: number }[];
}

export const MANSION_BOARD: BoardLayout = {
  id: 'mansion',
  name: 'Mansión Tudor',
  subtitle: 'El clásico recinto de gala con pasillos amplios y piscina central',
  poolLocation: 'Piscina en el Patio Central',
  cols: 24,
  rows: 25,
  pool: {
    id: 'pool',
    name: 'Piscina',
    x: 8,
    y: 9,
    w: 7,
    h: 5,
    rects: [{ x: 8, y: 9, w: 7, h: 5 }],
    polygon: [
      [8, 9],
      [15, 9],
      [15, 14],
      [8, 14]
    ],
    doors: [
      { x: 12, y: 8, side: 'top' },
      { x: 8, y: 14, side: 'bottom' },
      { x: 14, y: 14, side: 'bottom' }
    ]
  },
  rooms: [
    {
      // Rectángulo completo; la entrada está en la esquina inferior derecha.
      id: 'spa',
      name: 'Spa',
      theme: 'spa',
      x: 0,
      y: 0,
      w: 5,
      h: 6,
      rects: [{ x: 0, y: 0, w: 5, h: 6 }],
      polygon: [
        [0, 0],
        [5, 0],
        [5, 5],
        [4, 6],
        [0, 6]
      ],
      doors: [{ x: 4, y: 6, side: 'bottom' }],
      secretPassageTo: 'guest-house'
    },
    {
      // Rectángulo limpio: puerta lateral al pasillo y puerta inferior.
      id: 'theater',
      name: 'Teatro',
      theme: 'theater',
      x: 7,
      y: 0,
      w: 4,
      h: 6,
      rects: [{ x: 7, y: 0, w: 4, h: 6 }],
      polygon: [
        [7, 0],
        [11, 0],
        [11, 6],
        [7, 6]
      ],
      doors: [
        { x: 11, y: 2, side: 'right' },
        { x: 8, y: 6, side: 'bottom' }
      ]
    },
    {
      // Cuerpo principal más un nicho que se asoma al pasillo inferior.
      id: 'living-room',
      name: 'Salón',
      theme: 'lounge',
      x: 12,
      y: 0,
      w: 5,
      h: 7,
      rects: [
        { x: 12, y: 0, w: 5, h: 6 },
        { x: 13, y: 6, w: 2, h: 1 }
      ],
      polygon: [
        [12, 0],
        [17, 0],
        [17, 6],
        [15, 6],
        [15, 7],
        [13, 7],
        [13, 6],
        [12, 6]
      ],
      doors: [
        { x: 11, y: 4, side: 'left' },
        { x: 13, y: 7, side: 'bottom' }
      ]
    },
    {
      // Pared izquierda recta; esquinas cortadas arriba y abajo a la derecha.
      // El original no marca puerta aquí: se usa la esquina inferior izquierda.
      id: 'observatory',
      name: 'Observatorio',
      theme: 'observatory',
      x: 19,
      y: 0,
      w: 5,
      h: 7,
      rects: [
        { x: 19, y: 0, w: 4, h: 1 },
        { x: 19, y: 1, w: 5, h: 4 },
        { x: 19, y: 5, w: 4, h: 2 }
      ],
      polygon: [
        [19, 0],
        [23, 0],
        [24, 1],
        [24, 4],
        [23, 6],
        [23, 7],
        [19, 7]
      ],
      doors: [{ x: 18, y: 6, side: 'left' }],
      secretPassageTo: 'kitchen'
    },
    {
      // Escalón superior e inferior: la parte izquierda sobresale 1 fila.
      id: 'patio',
      name: 'Terraza',
      theme: 'patio',
      x: 0,
      y: 8,
      w: 6,
      h: 8,
      rects: [
        { x: 0, y: 8, w: 3, h: 1 },
        { x: 0, y: 9, w: 6, h: 6 },
        { x: 0, y: 15, w: 3, h: 1 }
      ],
      polygon: [
        [0, 8],
        [3, 8],
        [3, 9],
        [6, 9],
        [6, 15],
        [3, 15],
        [3, 16],
        [0, 16]
      ],
      doors: [
        { x: 4, y: 8, side: 'top' },
        { x: 6, y: 10, side: 'right' },
        { x: 6, y: 13, side: 'right' },
        { x: 4, y: 15, side: 'bottom' }
      ]
    },
    {
      // Hexágono: esquinas diagonales a la derecha (arriba y abajo).
      id: 'hall',
      name: 'Vestíbulo',
      theme: 'hall',
      x: 16,
      y: 9,
      w: 7,
      h: 6,
      rects: [
        { x: 16, y: 9, w: 5, h: 1 },
        { x: 16, y: 10, w: 7, h: 4 },
        { x: 16, y: 14, w: 6, h: 1 }
      ],
      polygon: [
        [16, 9],
        [20, 9],
        [23, 10],
        [23, 14],
        [21, 15],
        [16, 15]
      ],
      doors: [
        { x: 18, y: 8, side: 'top' },
        { x: 15, y: 11, side: 'left' }
      ]
    },
    {
      id: 'kitchen',
      name: 'Cocina',
      theme: 'kitchen',
      x: 0,
      y: 18,
      w: 6,
      h: 7,
      rects: [{ x: 0, y: 18, w: 6, h: 7 }],
      polygon: [
        [0, 18],
        [6, 18],
        [6, 25],
        [0, 25]
      ],
      doors: [{ x: 5, y: 17, side: 'top' }],
      secretPassageTo: 'observatory'
    },
    {
      // Sección superior más angosta (5) y sección inferior más ancha (6).
      id: 'dining-room',
      name: 'Comedor',
      theme: 'dining',
      x: 8,
      y: 16,
      w: 6,
      h: 9,
      rects: [
        { x: 8, y: 16, w: 5, h: 3 },
        { x: 8, y: 19, w: 6, h: 6 }
      ],
      polygon: [
        [8, 16],
        [13, 16],
        [13, 19],
        [14, 19],
        [14, 25],
        [8, 25]
      ],
      doors: [
        { x: 10, y: 15, side: 'top' },
        { x: 13, y: 17, side: 'right' }
      ]
    },
    {
      id: 'guest-house',
      name: 'Habitación de Huéspedes',
      theme: 'guest',
      x: 17,
      y: 17,
      w: 7,
      h: 8,
      rects: [
        { x: 17, y: 17, w: 2, h: 1 },
        { x: 17, y: 18, w: 7, h: 7 }
      ],
      polygon: [
        [17, 17],
        [19, 17],
        [19, 18],
        [24, 18],
        [24, 25],
        [17, 25]
      ],
      doors: [{ x: 16, y: 17, side: 'left' }],
      secretPassageTo: 'spa'
    }
  ],
  // Casillas decorativas (ladrillo, setos, muros) que no se pueden pisar.
  blockedTiles: [
    // Franja derecha
    { x: 23, y: 0 },
    { x: 23, y: 5 },
    { x: 23, y: 6 },
    { x: 23, y: 7 },
    { x: 23, y: 9 },
    { x: 23, y: 10 },
    { x: 23, y: 11 },
    { x: 23, y: 12 },
    { x: 23, y: 13 },
    { x: 23, y: 14 },
    { x: 23, y: 16 },
    { x: 23, y: 17 },
    // Ladrillo bajo el Observatorio y bajo las diagonales del Vestíbulo
    { x: 21, y: 7 },
    { x: 22, y: 7 },
    { x: 21, y: 9 },
    { x: 22, y: 9 },
    { x: 22, y: 14 },
    // Setos y muro sobre la Habitación de Huéspedes
    { x: 20, y: 16 },
    { x: 21, y: 16 },
    { x: 22, y: 16 },
    { x: 19, y: 17 },
    { x: 20, y: 17 },
    { x: 21, y: 17 },
    { x: 22, y: 17 },
    // Esquinas y salientes exteriores cerrados
    { x: 23, y: 8 },
    { x: 23, y: 15 },
    { x: 6, y: 24 },
    { x: 7, y: 24 },
    { x: 15, y: 24 },
    { x: 16, y: 24 }
  ],
  // Las 12 casillas "?" del original
  intrigueTiles: [
    { x: 11, y: 0 },
    { x: 6, y: 3 },
    { x: 2, y: 6 },
    { x: 9, y: 7 },
    { x: 17, y: 5 },
    { x: 13, y: 8 },
    { x: 7, y: 11 },
    { x: 12, y: 14 },
    { x: 3, y: 15 },
    { x: 17, y: 15 },
    { x: 15, y: 18 },
    { x: 7, y: 19 }
  ],
  startPositions: [
    { charId: 'scarlett', x: 7, y: 24 },
    { charId: 'mustard', x: 0, y: 16 },
    { charId: 'white', x: 6, y: 0 },
    { charId: 'green', x: 17, y: 0 },
    { charId: 'peacock', x: 21, y: 8 },
    { charId: 'plum', x: 15, y: 24 },
    { charId: 'rose', x: 0, y: 7 },
    { charId: 'brunette', x: 21, y: 15 }
  ]
};

export function getBoardByMapId(mapId: string): BoardLayout {
  if (mapId === 'mansion') return MANSION_BOARD;
  return MANSION_BOARD;
}
