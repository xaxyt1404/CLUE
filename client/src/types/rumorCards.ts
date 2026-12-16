import { CHARACTERS, WEAPONS, type WeaponName } from './game';

export type RumorCategory = 'suspect' | 'weapon' | 'room';

export type BoardMapKey = 'mansion' | 'hotel' | 'yacht';

export interface RumorCardData {
  id: string;
  category: RumorCategory;
  name: string;
  /** Ruta pública (ej. /characters/scarlett.jpeg o /maps/mansion/spa.png) */
  image: string;
}

/* Mapea el id del tablero activo a su carpeta dentro de client/public/maps/ */
const MAP_FOLDER_BY_ID: Record<string, BoardMapKey> = {
  mansion: 'mansion',
  riviera: 'hotel',
  hotel: 'hotel',
  eclipse: 'yacht',
  yacht: 'yacht'
};

export function resolveBoardFolder(mapId?: string): BoardMapKey {
  if (!mapId) return 'mansion';
  return MAP_FOLDER_BY_ID[mapId] ?? 'mansion';
}

/* Función para obtener la imagen de una habitación según el tablero activo */
export function getRoomCardImage(roomId: string, mapId?: string): string {
  const folder = resolveBoardFolder(mapId);
  return `/maps/${folder}/${roomId}.png`;
}

const WEAPON_IMAGE_IDS: Record<WeaponName, string> = {
  Candelabro: 'candelabro',
  Cuchillo: 'cuchillo',
  Cuerda: 'cuerda',
  Pistola: 'pistola',
  'Bate de béisbol': 'bate',
  Mancuerna: 'mancuerna',
  Trofeo: 'trofeo',
  Hacha: 'hacha',
  Veneno: 'veneno'
};

export const ROOMS = [
  { id: 'vestibulo', name: 'Vestíbulo' },
  { id: 'comedor', name: 'Comedor' },
  { id: 'cocina', name: 'Cocina' },
  { id: 'terraza', name: 'Terraza' },
  { id: 'sala', name: 'Sala de estar' },
  { id: 'spa', name: 'Spa' },
  { id: 'observatorio', name: 'Observatorio' },
  { id: 'huespedes', name: 'Casa de huéspedes' },
  { id: 'teatro', name: 'Teatro' }
] as const;

const toTitleCase = (text: string) =>
  text.charAt(0) + text.slice(1).toLowerCase();

/* Sospechosos: reutilizan las imágenes de client/public/characters/ */
export const SUSPECT_CARDS: RumorCardData[] = CHARACTERS.map((character) => ({
  id: character.id,
  category: 'suspect',
  name: toTitleCase(character.shortName),
  image: `/characters/${character.id}.jpeg`
}));

export const WEAPON_CARDS: RumorCardData[] = WEAPONS.map((weapon) => ({
  id: WEAPON_IMAGE_IDS[weapon],
  category: 'weapon',
  name: weapon,
  image: `/img/rumor/weapons/${WEAPON_IMAGE_IDS[weapon]}.webp`
}));

export function buildRoomCards(
  mapId?: string,
  roomsList: readonly { id: string; name: string }[] = ROOMS
): RumorCardData[] {
  return roomsList.map((room) => ({
    id: room.id,
    category: 'room',
    name: room.name,
    image: getRoomCardImage(room.id, mapId)
  }));
}

export const ROOM_CARDS: RumorCardData[] = buildRoomCards('mansion');

export function buildRumorDeck(
  mapId?: string,
  roomsList?: readonly { id: string; name: string }[]
): RumorCardData[] {
  return [...SUSPECT_CARDS, ...WEAPON_CARDS, ...buildRoomCards(mapId, roomsList)];
}

export const RUMOR_CARDS: RumorCardData[] = buildRumorDeck('mansion');