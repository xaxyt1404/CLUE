export interface BoardDoor {
  x: number;
  y: number;
  side: 'top' | 'bottom' | 'left' | 'right';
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
    doors: [
      { x: 11, y: 8, side: 'top' },
      { x: 7, y: 11, side: 'left' },
      { x: 11, y: 14, side: 'bottom' },
      { x: 15, y: 11, side: 'right' }
    ]
  },
  rooms: [
    {
      id: 'spa',
      name: 'Spa',
      theme: 'spa',
      x: 0,
      y: 0,
      w: 5,
      h: 6,
      doors: [{ x: 5, y: 4, side: 'right' }],
      secretPassageTo: 'guest-house'
    },
    {
      id: 'theater',
      name: 'Teatro',
      theme: 'theater',
      x: 7,
      y: 0,
      w: 4,
      h: 6,
      doors: [
        { x: 6, y: 3, side: 'left' },
        { x: 11, y: 1, side: 'right' },
        { x: 8, y: 6, side: 'bottom' }
      ]
    },
    {
      id: 'living-room',
      name: 'Salón',
      theme: 'lounge',
      x: 12,
      y: 0,
      w: 5,
      h: 6,
      doors: [
        { x: 11, y: 3, side: 'left' },
        { x: 13, y: 6, side: 'bottom' }
      ]
    },
    {
      id: 'observatory',
      name: 'Observatorio',
      theme: 'observatory',
      x: 19,
      y: 0,
      w: 5,
      h: 7,
      doors: [{ x: 18, y: 5, side: 'left' }],
      secretPassageTo: 'kitchen'
    },
    {
      id: 'patio',
      name: 'Terraza',
      theme: 'patio',
      x: 0,
      y: 9,
      w: 6,
      h: 6,
      doors: [
        { x: 5, y: 8, side: 'top' },
        { x: 6, y: 11, side: 'right' },
        { x: 5, y: 15, side: 'bottom' }
      ]
    },
    {
      id: 'hall',
      name: 'Vestíbulo',
      theme: 'hall',
      x: 16,
      y: 9,
      w: 7,
      h: 6,
      doors: [
        { x: 15, y: 11, side: 'left' },
        { x: 17, y: 15, side: 'bottom' },
        { x: 20, y: 15, side: 'bottom' }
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
      doors: [{ x: 6, y: 20, side: 'right' }],
      secretPassageTo: 'observatory'
    },
    {
      id: 'dining-room',
      name: 'Comedor',
      theme: 'dining',
      x: 8,
      y: 16,
      w: 6,
      h: 9,
      doors: [
        { x: 10, y: 15, side: 'top' },
        { x: 12, y: 15, side: 'top' },
        { x: 7, y: 19, side: 'left' }
      ]
    },
    {
      id: 'guest-house',
      name: 'Casa de Invitados',
      theme: 'guest',
      x: 17,
      y: 18,
      w: 7,
      h: 7,
      doors: [
        { x: 16, y: 18, side: 'left' },
        { x: 20, y: 17, side: 'top' }
      ],
      secretPassageTo: 'spa'
    }
  ],
  blockedTiles: [
    { x: 23, y: 7 },
    { x: 23, y: 8 },
    { x: 23, y: 9 },
    { x: 23, y: 10 },
    { x: 23, y: 11 },
    { x: 23, y: 12 },
    { x: 23, y: 13 },
    { x: 23, y: 14 },
    { x: 23, y: 15 },
    { x: 22, y: 16 },
    { x: 23, y: 16 },
    { x: 22, y: 17 },
    { x: 23, y: 17 }
  ],
  intrigueTiles: [
    { x: 11, y: 1 },
    { x: 6, y: 3 },
    { x: 18, y: 5 },
    { x: 2, y: 6 },
    { x: 9, y: 7 },
    { x: 13, y: 8 },
    { x: 7, y: 11 },
    { x: 11, y: 14 },
    { x: 3, y: 15 },
    { x: 17, y: 15 },
    { x: 15, y: 18 },
    { x: 7, y: 19 }
  ],
  startPositions: [
    { charId: 'green', x: 0, y: 7 },
    { charId: 'white', x: 6, y: 0 },
    { charId: 'peacock', x: 11, y: 0 },
    { charId: 'plum', x: 18, y: 0 },
    { charId: 'rose', x: 0, y: 16 },
    { charId: 'mustard', x: 6, y: 24 },
    { charId: 'scarlett', x: 14, y: 24 },
    { charId: 'brunette', x: 22, y: 15 }
  ]
};

export function getBoardByMapId(mapId: string): BoardLayout {
  if (mapId === 'mansion') return MANSION_BOARD;
  return MANSION_BOARD;
}