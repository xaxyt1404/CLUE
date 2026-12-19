import { CHARACTERS, WEAPONS, type WeaponName } from './game';

export type RumorCategory = 'suspect' | 'weapon' | 'room';

export type BoardMapKey = 'mansion' | 'hotel' | 'yacht';

export interface RoomDefinition {
  id: string;
  name: string;
}

export interface RumorCardData {
  id: string;
  category: RumorCategory;
  name: string;
  /** Ruta pública (ej. /characters/scarlett.jpeg o /rooms/mansion/spa.png) */
  image: string;
}

/* Consulta el id del mapa activo y resuelve su subcarpeta en public/rooms/ */
const MAP_FOLDER_BY_ID: Record<BoardMapKey, BoardMapKey> = {
  mansion: 'mansion',
  hotel: 'hotel',
  yacht: 'yacht'
};

export function isBoardMapKey(mapId?: string): mapId is BoardMapKey {
  return mapId === 'mansion' || mapId === 'hotel' || mapId === 'yacht';
}

export function resolveBoardFolder(mapId?: string): BoardMapKey {
  if (isBoardMapKey(mapId)) {
    return MAP_FOLDER_BY_ID[mapId];
  }
  return 'mansion';
}

/* Habitaciones por mapa (9 por escenario) */
export const MANSION_ROOMS: readonly RoomDefinition[] = [
  { id: 'vestibulo', name: 'Vestíbulo' },
  { id: 'comedor', name: 'Comedor' },
  { id: 'cocina', name: 'Cocina' },
  { id: 'terraza', name: 'Terraza' },
  { id: 'sala', name: 'Sala de estar' },
  { id: 'spa', name: 'Spa' },
  { id: 'observatorio', name: 'Observatorio' },
  { id: 'huespedes', name: 'Habitación de huéspedes' },
  { id: 'teatro', name: 'Teatro' }
] as const;

// TODO: Completar las 9 habitaciones del Hotel cuando esté listo su mapa
export const HOTEL_ROOMS: readonly RoomDefinition[] = [
  // { id: 'habitacion-1', name: 'Habitación 1' },
  // { id: 'habitacion-2', name: 'Habitación 2' },
  // { id: 'habitacion-3', name: 'Habitación 3' },
  // { id: 'habitacion-4', name: 'Habitación 4' },
  // { id: 'habitacion-5', name: 'Habitación 5' },
  // { id: 'habitacion-6', name: 'Habitación 6' },
  // { id: 'habitacion-7', name: 'Habitación 7' },
  // { id: 'habitacion-8', name: 'Habitación 8' },
  // { id: 'habitacion-9', name: 'Habitación 9' }
] as const;

// TODO: Completar las 9 habitaciones del Yate cuando esté listo su mapa
export const YACHT_ROOMS: readonly RoomDefinition[] = [
  // { id: 'camarote-1', name: 'Camarote 1' },
  // { id: 'camarote-2', name: 'Camarote 2' },
  // { id: 'camarote-3', name: 'Camarote 3' },
  // { id: 'camarote-4', name: 'Camarote 4' },
  // { id: 'camarote-5', name: 'Camarote 5' },
  // { id: 'camarote-6', name: 'Camarote 6' },
  // { id: 'camarote-7', name: 'Camarote 7' },
  // { id: 'camarote-8', name: 'Camarote 8' },
  // { id: 'camarote-9', name: 'Camarote 9' }
] as const;

const ROOMS_BY_MAP: Record<BoardMapKey, readonly RoomDefinition[]> = {
  mansion: MANSION_ROOMS,
  hotel: HOTEL_ROOMS,
  yacht: YACHT_ROOMS
};

/* Devuelve estrictamente las habitaciones del mapa solicitado (sin fallback a otro mapa) */
export function getRoomsForMap(mapId?: string): readonly RoomDefinition[] {
  if (!isBoardMapKey(mapId)) {
    return [];
  }
  return ROOMS_BY_MAP[mapId];
}

/* Obtiene la ruta de imagen según el mapa activo y el id de la habitación */
export function getRoomCardImage(roomId: string, mapId?: string): string {
  const folder = resolveBoardFolder(mapId);
  return `/rooms/${folder}/${roomId}.png`;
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

export const ROOMS = MANSION_ROOMS;

const toTitleCase = (text: string) =>
  text.charAt(0) + text.slice(1).toLowerCase();

/* Sospechosos */
export const SUSPECT_CARDS: RumorCardData[] = CHARACTERS.map((character) => ({
  id: character.id,
  category: 'suspect',
  name: toTitleCase(character.shortName),
  image: `/characters/${character.id}.png`
}));

/* Armas */
export const WEAPON_CARDS: RumorCardData[] = WEAPONS.map((weapon) => ({
  id: WEAPON_IMAGE_IDS[weapon],
  category: 'weapon',
  name: weapon,
  image: `/rumor/weapons/${WEAPON_IMAGE_IDS[weapon]}.png`
}));

/* Cartas de habitación estrictamente del mapa activo */
export function buildRoomCards(
  mapId?: string,
  roomsList?: readonly RoomDefinition[]
): RumorCardData[] {
  const activeRooms = roomsList ?? getRoomsForMap(mapId);
  return activeRooms.map((room) => ({
    id: room.id,
    category: 'room',
    name: room.name,
    image: getRoomCardImage(room.id, mapId)
  }));
}

export const ROOM_CARDS: RumorCardData[] = buildRoomCards('mansion');

export function buildRumorDeck(
  mapId?: string,
  roomsList?: readonly RoomDefinition[]
): RumorCardData[] {
  return [...SUSPECT_CARDS, ...WEAPON_CARDS, ...buildRoomCards(mapId, roomsList)];
}

export const RUMOR_CARDS: RumorCardData[] = buildRumorDeck('mansion');