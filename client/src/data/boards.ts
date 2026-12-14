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
  /** Room outline in board-grid coordinates; points follow the visible wall contour. */
  shape: { x: number; y: number }[];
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
  shape: { x: number; y: number }[];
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
  /** Rows of the original stone-floor grid; # is walkable and . is outside the path. */
  walkableRows: string[];
  intrigueTiles: { x: number; y: number }[];
  startPositions: { charId: string; x: number; y: number }[];
}

export const MANSION_BOARD: BoardLayout = {
  id: 'mansion',
  name: 'Mansión Tudor',
  subtitle: 'El clásico recinto de gala con pasillos amplios y piscina central',
  poolLocation: 'Piscina en el Patio Central',
  cols: 27,
  rows: 29,
  pool: {
    id: 'pool',
    name: 'Piscina',
    x: 10,
    y: 11,
    w: 8,
    h: 6,
    doors: [{ x: 14, y: 17, side: 'bottom' }],
    shape: [
      { x: 10.1, y: 11.1 }, { x: 17.9, y: 11.1 },
      { x: 17.9, y: 16.9 }, { x: 10.1, y: 16.9 }
    ]
  },
  rooms: [
    {
      id: 'spa', name: 'Spa', theme: 'spa',
      x: 0, y: 0, w: 4, h: 7,
      doors: [{ x: 4, y: 5, side: 'right' }],
      shape: [
        { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 5.2 },
        { x: 3.55, y: 6.2 }, { x: 0, y: 6.2 }
      ],
      secretPassageTo: 'guest-house'
    },
    {
      id: 'theater', name: 'Teatro', theme: 'theater',
      x: 8, y: 0, w: 5, h: 8,
      doors: [{ x: 11, y: 8, side: 'bottom' }],
      shape: [
        { x: 8, y: 0 }, { x: 13, y: 0 }, { x: 13, y: 7.2 },
        { x: 12.5, y: 8 }, { x: 8.5, y: 8 }, { x: 8, y: 7.3 }
      ]
    },
    {
      id: 'living-room', name: 'Salón', theme: 'lounge',
      x: 14, y: 0, w: 6, h: 9,
      doors: [{ x: 16, y: 9, side: 'bottom' }],
      shape: [
        { x: 14, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 7.6 },
        { x: 19.2, y: 8.5 }, { x: 18, y: 9 }, { x: 15, y: 9 },
        { x: 14, y: 8 }
      ]
    },
    {
      id: 'observatory', name: 'Observatorio', theme: 'observatory',
      x: 22, y: 0, w: 5, h: 9,
      doors: [{ x: 21, y: 8, side: 'left' }],
      shape: [
        { x: 23, y: 0 }, { x: 27, y: 0 }, { x: 27, y: 9 },
        { x: 25, y: 9 }, { x: 22, y: 8 }, { x: 22, y: 1 }
      ],
      secretPassageTo: 'kitchen'
    },
    {
      id: 'patio', name: 'Terraza', theme: 'patio',
      x: 0, y: 10, w: 8, h: 9,
      doors: [{ x: 8, y: 12, side: 'right' }],
      shape: [
        { x: 0, y: 10 }, { x: 4, y: 10 }, { x: 4, y: 11 },
        { x: 8, y: 11 }, { x: 8, y: 18 }, { x: 0, y: 18 }
      ]
    },
    {
      id: 'hall', name: 'Vestíbulo', theme: 'hall',
      x: 19, y: 11, w: 8, h: 8,
      doors: [{ x: 18, y: 15, side: 'left' }],
      shape: [
        { x: 19, y: 11 }, { x: 27, y: 11 }, { x: 27, y: 18 },
        { x: 20, y: 18 }, { x: 19, y: 17 }
      ]
    },
    {
      id: 'kitchen', name: 'Cocina', theme: 'kitchen',
      x: 0, y: 22, w: 7, h: 7,
      doors: [{ x: 7, y: 22, side: 'right' }],
      shape: [
        { x: 0, y: 22 }, { x: 6, y: 22 }, { x: 6, y: 21 },
        { x: 7, y: 21 }, { x: 7, y: 29 }, { x: 0, y: 29 }
      ],
      secretPassageTo: 'observatory'
    },
    {
      id: 'dining-room', name: 'Comedor', theme: 'dining',
      x: 9, y: 19, w: 8, h: 10,
      doors: [{ x: 13, y: 18, side: 'top' }],
      shape: [
        { x: 10, y: 19 }, { x: 16, y: 19 }, { x: 16, y: 29 },
        { x: 9, y: 29 }, { x: 9, y: 24 }, { x: 10, y: 24 }
      ]
    },
    {
      id: 'guest-house', name: 'Habitación de Huéspedes', theme: 'guest',
      x: 21, y: 22, w: 6, h: 7,
      doors: [{ x: 20, y: 22, side: 'left' }],
      shape: [
        { x: 21, y: 22 }, { x: 27, y: 22 }, { x: 27, y: 29 },
        { x: 21, y: 29 }
      ],
      secretPassageTo: 'spa'
    }
  ],
  blockedTiles: [],
  walkableRows: [
    '.....###.....#.#.##...#....',
    '....#.##.....#....####.....',
    '.....###.....#.....####....',
    '......##.....#.#.....##....',
    '......##.....#.......#.....',
    '....#.##.....#..##.#.#.....',
    '....#.##.....#.......#.....',
    '########.....#.......#.....',
    '###############....#####...',
    '.########################..',
    '..#######################..',
    '..#.#...##........#........',
    '#.......##........#........',
    '####.##.##........#........',
    '##.#.#####........#..##....',
    '####.#####........#..####..',
    '#..#.##.##.................',
    '#.###...###...#............',
    '#...###############.#......',
    '.#########.......########..',
    '.#########.......#####.##..',
    '###.######.......#####.....',
    '##...#####.......####.#....',
    '.......##........###.......',
    '.......##......#..##....#..',
    '.......##.........##.......',
    '.#.....##.........##.......',
    '.......##.........##.......',
    '.......##.........##......#',
  ],
  intrigueTiles: [
    { x: 13, y: 1 },
    { x: 7, y: 4 },
    { x: 21, y: 6 },
    { x: 3, y: 8 },
    { x: 11, y: 9 },
    { x: 16, y: 10 },
    { x: 8, y: 14 },
    { x: 14, y: 17 },
    { x: 4, y: 18 },
    { x: 20, y: 18 },
    { x: 18, y: 22 },
    { x: 8, y: 23 },
  ],
  startPositions: [
    { charId: 'scarlett', x: 7, y: 24 },
    { charId: 'mustard', x: 0, y: 16 },
    { charId: 'white', x: 6, y: 0 },
    { charId: 'green', x: 17, y: 0 },
    { charId: 'peacock', x: 23, y: 8 },
    { charId: 'plum', x: 15, y: 24 },
    { charId: 'rose', x: 0, y: 7 },
    { charId: 'brunette', x: 23, y: 15 }
  ]
};

export function getBoardByMapId(mapId: string): BoardLayout {
  if (mapId === 'mansion') return MANSION_BOARD;
  return MANSION_BOARD;
}