import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import {
  useParams,
  useLocation,
  useNavigate,
  useSearchParams
} from 'react-router-dom';
import {
  Clock,
  Sparkles,
  BookOpen,
  MessageSquare,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  ArrowLeft,
  Send,
  X,
  Footprints,
  Crosshair,
  Maximize2
} from 'lucide-react';
import {
  CHARACTERS,
  MAP_OPTIONS,
  WEAPONS,
  INTRIGUE_ACTION_TEMPLATES,
  type IntrigueCard
} from '../types/game';
import { getBoardByMapId, type BoardDoor } from '../data/boards';
import { usePlayerIdentity } from '../hooks/usePlayerIdentity';
import { Dice3D } from '../components/Dice3D';
import { RoomFurniture } from '../components/RoomFurniture';
import '../styles/GamePage.css';

interface GameLocationState {
  mapId?: string;
  myCharacterId?: string;
  players?: {
    id: string;
    name: string;
    characterId: string | null;
    total?: number;
  }[];
}

interface TokenState {
  charId: string;
  x: number;
  y: number;
  inRoomId: string | null;
}

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  system?: boolean;
}

const INITIAL_CLUE_CARDS = [
  { id: 'c1', category: 'Sospechoso', name: 'Coronel Mostaza' },
  { id: 'c2', category: 'Arma', name: 'Candelabro' },
  { id: 'c3', category: 'Habitación', name: 'Teatro' }
];

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function rollFairDie(): number {
  const array = new Uint32Array(1);
  crypto.getRandomValues(array);
  return (array[0] % 6) + 1;
}

function keyOf(x: number, y: number): string {
  return `${x},${y}`;
}

function formatRoomName(room: {
  id: string;
  name: string;
  theme?: string;
}): string {
  if (
    room.theme === 'guest' ||
    room.id === 'guest' ||
    /casa de invitados|casa de hu[eé]spedes/i.test(room.name)
  ) {
    return 'Habitación de Huéspedes';
  }
  return room.name;
}

function getBoxRects(box: {
  x: number;
  y: number;
  w: number;
  h: number;
  rects?: { x: number; y: number; w: number; h: number }[];
}): { x: number; y: number; w: number; h: number }[] {
  return box.rects && box.rects.length > 0
    ? box.rects
    : [{ x: box.x, y: box.y, w: box.w, h: box.h }];
}

function getBoxPolygon(box: {
  x: number;
  y: number;
  w: number;
  h: number;
  polygon?: [number, number][];
}): [number, number][] {
  if (box.polygon && box.polygon.length > 0) {
    return box.polygon;
  }
  return [
    [box.x, box.y],
    [box.x + box.w, box.y],
    [box.x + box.w, box.y + box.h],
    [box.x, box.y + box.h]
  ];
}

function buildPolygonClipPath(
  polygon: [number, number][],
  bbox: { x: number; y: number; w: number; h: number }
): string {
  const pts = polygon.map(([gx, gy]) => {
    const px = ((gx - bbox.x) / bbox.w) * 100;
    const py = ((gy - bbox.y) / bbox.h) * 100;
    return `${px}% ${py}%`;
  });
  return `polygon(${pts.join(', ')})`;
}

function buildBoardDoorRule(
  selector: string,
  door: BoardDoor,
  cols: number,
  rows: number
): string {
  const cellW = (1 / cols) * 100;
  const cellH = (1 / rows) * 100;

  if (door.side === 'top') {
    return `${selector} { left: ${(door.x / cols) * 100}%; top: calc(${((door.y + 1) / rows) * 100}% - 3px); width: ${cellW}%; height: 6px; }`;
  }
  if (door.side === 'bottom') {
    return `${selector} { left: ${(door.x / cols) * 100}%; top: calc(${(door.y / rows) * 100}% - 3px); width: ${cellW}%; height: 6px; }`;
  }
  if (door.side === 'left') {
    return `${selector} { left: calc(${((door.x + 1) / cols) * 100}% - 3px); top: ${(door.y / rows) * 100}%; width: 6px; height: ${cellH}%; }`;
  }
  return `${selector} { left: calc(${(door.x / cols) * 100}% - 3px); top: ${(door.y / rows) * 100}%; width: 6px; height: ${cellH}%; }`;
}

function getDefaultFollowZoom(): number {
  if (typeof window === 'undefined') return 1.55;
  return window.innerWidth < 768 ? 1.95 : 1.55;
}

function getSharedTileOffset(
  index: number,
  total: number
): { dx: number; dy: number; scale: number } {
  if (total <= 1) return { dx: 0, dy: 0, scale: 1 };
  const angle = (index / total) * Math.PI * 2 - Math.PI / 4;
  const radius = total === 2 ? 22 : 26;
  return {
    dx: Math.round(Math.cos(angle) * radius),
    dy: Math.round(Math.sin(angle) * radius),
    scale: total >= 4 ? 0.72 : 0.8
  };
}

export function GamePage() {
  const { roomCode = 'SALA' } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { identity } = usePlayerIdentity();

  const navState = (location.state as GameLocationState | null) ?? {};
  const mapId = searchParams.get('map') ?? navState.mapId ?? 'mansion';
  const board = useMemo(() => getBoardByMapId(mapId), [mapId]);
  const mapMeta = MAP_OPTIONS.find((m) => m.id === mapId) ?? MAP_OPTIONS[0];

  const myCharId = navState.myCharacterId ?? 'scarlett';
  const myChar = CHARACTERS.find((c) => c.id === myCharId) ?? CHARACTERS[0];

  const [tokens, setTokens] = useState<TokenState[]>(() =>
    (board.startPositions ?? []).map((sp) => ({
      charId: sp.charId,
      x: sp.x,
      y: sp.y,
      inRoomId: null
    }))
  );

  const [turnPhase, setTurnPhase] = useState<
    'READY_TO_ROLL' | 'ROLLING' | 'SHOWING_RESULT' | 'MOVING' | 'TURN_DONE'
  >('READY_TO_ROLL');
  const [rollCount, setRollCount] = useState<number>(0);
  const [diceValues, setDiceValues] = useState<[number | null, number | null]>([
    null,
    null
  ]);
  const [stepsRemaining, setStepsRemaining] = useState<number>(0);

  // Sobre confidencial sellado al iniciar partida
  const [confidentialEnvelope] = useState(() => {
    const suspect = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id;
    const weapon = WEAPONS[Math.floor(Math.random() * WEAPONS.length)];
    const room = board.rooms[Math.floor(Math.random() * board.rooms.length)].id;
    return { suspect, weapon, room };
  });

  // Mazo barajado de 26 cartas (8 de Tiempo + 18 de Acción)
  const [intrigueDeck, setIntrigueDeck] = useState<IntrigueCard[]>(() => {
    const timeCards: IntrigueCard[] = Array.from({ length: 8 }, (_, i) => ({
      id: `time-${i + 1}`,
      type: 'TIME',
      title: 'Carta de Tiempo',
      timing: 'Automática al robarse',
      description: 'Avanza el reloj global. Quien robe la 8.ª carta queda eliminado.'
    }));

    const actionCards: IntrigueCard[] = [];
    INTRIGUE_ACTION_TEMPLATES.forEach((tpl, idx) => {
      const copies = idx === 0 ? 4 : 2;
      for (let c = 0; c < copies; c++) {
        actionCards.push({ ...tpl, id: `act-${idx}-${c}` });
      }
    });

    return [...timeCards, ...actionCards].sort(() => Math.random() - 0.5);
  });

  const [timeRevealed, setTimeRevealed] = useState<number>(0);
  const [myIntrigueHand, setMyIntrigueHand] = useState<IntrigueCard[]>([]);
  const [isEliminated, setIsEliminated] = useState(false);

  // Modales de juego
  const [rumorModalRoomId, setRumorModalRoomId] = useState<string | null>(null);
  const [rumorSuspect, setRumorSuspect] = useState<string>(CHARACTERS[0].id);
  const [rumorWeapon, setRumorWeapon] = useState<string>(WEAPONS[0]);
  const [rumorResponseState, setRumorResponseState] = useState<{
    active: boolean;
    resultText: string | null;
  } | null>(null);

  const [poolAccusationOpen, setPoolAccusationOpen] = useState(false);
  const [accuseSuspect, setAccuseSuspect] = useState<string>(CHARACTERS[0].id);
  const [accuseWeapon, setAccuseWeapon] = useState<string>(WEAPONS[0]);
  const [accuseRoom, setAccuseRoom] = useState<string>(board.rooms[0].id);
  const [matchOutcome, setMatchOutcome] = useState<'WON' | 'ELIMINATED' | null>(
    null
  );

  const [intrigueFanOpen, setIntrigueFanOpen] = useState(false);
  const [revealedDrawnCard, setRevealedDrawnCard] = useState<IntrigueCard | null>(
    null
  );

  // Cámara y zoom
  const [cameraMode, setCameraMode] = useState<'follow' | 'overview'>('follow');
  const [zoom, setZoom] = useState<number>(() => getDefaultFollowZoom());
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragRef = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0
  });

  const boardCanvasRef = useRef<HTMLDivElement | null>(null);
  const dynamicStyleRef = useRef<HTMLStyleElement | null>(null);

  const [activeDrawer, setActiveDrawer] = useState<
    'none' | 'notes' | 'rumors' | 'intrigue' | 'chat'
  >('none');

  const [notesState, setNotesState] = useState<Record<string, string>>({});

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'Mesa',
      text: `Partida iniciada en ${board.name}. Toca los dados para comenzar tu turno.`,
      system: true
    }
  ]);
  const [chatInput, setChatInput] = useState('');

  const myToken = tokens.find((t) => t.charId === myCharId) ?? tokens[0];

  const triggerIntrigueDraw = useCallback(() => {
    if (intrigueDeck.length === 0 || isEliminated) return;
    setRevealedDrawnCard(null);
    setIntrigueFanOpen(true);
  }, [intrigueDeck.length, isEliminated]);

  const handlePickFanCard = () => {
    if (intrigueDeck.length === 0) return;
    const [drawn, ...rest] = intrigueDeck;
    setIntrigueDeck(rest);
    setRevealedDrawnCard(drawn);

    if (drawn.type === 'TIME') {
      const nextTime = timeRevealed + 1;
      setTimeRevealed(nextTime);
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: `⏳ ¡Carta de Tiempo revelada (${nextTime}/8)!`,
          system: true
        }
      ]);
      if (nextTime >= 8) {
        setIsEliminated(true);
        setMyIntrigueHand([]);
        setMatchOutcome('ELIMINATED');
      }
    } else {
      setMyIntrigueHand((prev) => [...prev, drawn]);
    }
  };

  const focusOnCoords = useCallback(
    (tileX: number, tileY: number, customZoom?: number) => {
      const canvasEl = boardCanvasRef.current;
      if (!canvasEl) return;

      const targetZoom = customZoom ?? getDefaultFollowZoom();
      const baseWidth = canvasEl.clientWidth;
      const baseHeight = canvasEl.clientHeight;
      if (baseWidth === 0 || baseHeight === 0) return;

      const normX = (tileX + 0.5) / board.cols - 0.5;
      const normY = (tileY + 0.5) / board.rows - 0.5;

      setZoom(targetZoom);
      setPan({
        x: Math.round(-normX * baseWidth * targetZoom),
        y: Math.round(-normY * baseHeight * targetZoom)
      });
    },
    [board.cols, board.rows]
  );

  useEffect(() => {
    if (cameraMode !== 'follow' || !myToken) return;
    const frameId = requestAnimationFrame(() => {
      focusOnCoords(myToken.x, myToken.y);
    });
    return () => cancelAnimationFrame(frameId);
  }, [cameraMode, myToken?.x, myToken?.y, focusOnCoords]);

  const gridMeta = useMemo(() => {
    const insideRoom = new Set<string>();
    const blockedSet = new Set<string>();
    const intrigueSet = new Set<string>();
    const doorToRooms = new Map<string, string[]>();
    const startMap = new Map<string, string>();

    const registerDoor = (x: number, y: number, roomId: string) => {
      const k = keyOf(x, y);
      const existing = doorToRooms.get(k) ?? [];
      if (!existing.includes(roomId)) {
        doorToRooms.set(k, [...existing, roomId]);
      }
    };

    (board.rooms ?? []).forEach((room) => {
      getBoxRects(room).forEach((rect) => {
        for (let rx = rect.x; rx < rect.x + rect.w; rx++) {
          for (let ry = rect.y; ry < rect.y + rect.h; ry++) {
            insideRoom.add(keyOf(rx, ry));
          }
        }
      });
      (room.doors ?? []).forEach((d) => {
        registerDoor(d.x, d.y, room.id);
      });
    });

    getBoxRects(board.pool).forEach((rect) => {
      for (let px = rect.x; px < rect.x + rect.w; px++) {
        for (let py = rect.y; py < rect.y + rect.h; py++) {
          insideRoom.add(keyOf(px, py));
        }
      }
    });
    (board.pool.doors ?? []).forEach((d) => {
      registerDoor(d.x, d.y, board.pool.id);
    });

    (board.blockedTiles ?? []).forEach((b) => blockedSet.add(keyOf(b.x, b.y)));
    (board.intrigueTiles ?? []).forEach((t) => intrigueSet.add(keyOf(t.x, t.y)));
    (board.startPositions ?? []).forEach((s) =>
      startMap.set(keyOf(s.x, s.y), s.charId)
    );

    return { insideRoom, blockedSet, intrigueSet, doorToRooms, startMap };
  }, [board]);

  const tokenGrouping = useMemo(() => {
    const groups = new Map<string, string[]>();
    tokens.forEach((t) => {
      const posKey = t.inRoomId ? `room:${t.inRoomId}` : keyOf(t.x, t.y);
      const list = groups.get(posKey) ?? [];
      list.push(t.charId);
      groups.set(posKey, list);
    });
    return groups;
  }, [tokens]);

  const dynamicBoardCss = useMemo(() => {
    const poolPoly = getBoxPolygon(board.pool);
    const tiltDeg = cameraMode === 'follow' && !isDragging ? 5 : 0;

    const rules: string[] = [
      `.board-canvas--dynamic { aspect-ratio: ${board.cols} / ${board.rows}; transform: translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}) rotateX(${tiltDeg}deg); }`,
      `.board-grid--dynamic { grid-template-columns: repeat(${board.cols}, 1fr); grid-template-rows: repeat(${board.rows}, 1fr); }`,
      `.board-pool--dynamic { left: ${(board.pool.x / board.cols) * 100}%; top: ${(board.pool.y / board.rows) * 100}%; width: ${(board.pool.w / board.cols) * 100}%; height: ${(board.pool.h / board.rows) * 100}%; clip-path: ${buildPolygonClipPath(poolPoly, board.pool)}; }`
    ];

    (board.rooms ?? []).forEach((room) => {
      const roomPoly = getBoxPolygon(room);
      rules.push(
        `.board-room--${room.id} { left: ${(room.x / board.cols) * 100}%; top: ${(room.y / board.rows) * 100}%; width: ${(room.w / board.cols) * 100}%; height: ${(room.h / board.rows) * 100}%; clip-path: ${buildPolygonClipPath(roomPoly, room)}; }`
      );
      (room.doors ?? []).forEach((door, idx) => {
        rules.push(
          buildBoardDoorRule(
            `.board-door--${room.id}-${idx}`,
            door,
            board.cols,
            board.rows
          )
        );
      });
    });

    (board.pool.doors ?? []).forEach((door, idx) => {
      rules.push(
        buildBoardDoorRule(
          `.board-pool-door--${idx}`,
          door,
          board.cols,
          board.rows
        )
      );
    });

    tokens.forEach((tok) => {
      const posKey = tok.inRoomId ? `room:${tok.inRoomId}` : keyOf(tok.x, tok.y);
      const peers = tokenGrouping.get(posKey) ?? [tok.charId];
      const idx = peers.indexOf(tok.charId);
      const { dx, dy, scale } = getSharedTileOffset(idx, peers.length);

      rules.push(
        `.board-token--${tok.charId} { left: ${(tok.x / board.cols) * 100}%; top: ${(tok.y / board.rows) * 100}%; width: ${(1 / board.cols) * 100}%; height: ${(1 / board.rows) * 100}%; transform: translate(${dx}%, ${dy}%) scale(${scale}); }`
      );
    });

    return rules.join('\n');
  }, [board, pan.x, pan.y, zoom, tokens, tokenGrouping, cameraMode, isDragging]);

  useEffect(() => {
    if (dynamicStyleRef.current) {
      dynamicStyleRef.current.textContent = dynamicBoardCss;
    }
  }, [dynamicBoardCss]);

  // Motor BFS de movimiento:
  // 1. Solo vertical/horizontal (prohibidas diagonales).
  // 2. Fichas comparten casillas del pasillo sin bloquearse.
  // 3. Entrar a una habitación consume 1 paso adicional respecto a su puerta.
  // 4. Solo se sacrifican pasos sobrantes en casillas (?) o habitaciones VACÍAS para iniciar rumor.
  // 5. Habitaciones con >= 2 puertas pueden cruzarse como atajo (1 paso entrar + 1 paso salir por otra puerta).
  // 6. Pasadizos secretos consumen 1 paso (1 paso cruzar + 1 paso salir si sigues caminando).
  const reachableTiles = useMemo(() => {
    if (
      turnPhase !== 'MOVING' ||
      stepsRemaining <= 0 ||
      !myToken ||
      isEliminated
    ) {
      return new Set<string>();
    }

    const validTargets = new Set<string>();
    const visited = new Map<string, number>();
    const queue: { x: number; y: number; dist: number; fromRoomId?: string }[] =
      [];

    if (myToken.inRoomId) {
      if (myToken.inRoomId === board.pool.id) return validTargets;
      const currentRoom = board.rooms.find((r) => r.id === myToken.inRoomId);

      // Salida normal por puertas de la habitación actual (consume 1 paso)
      (currentRoom?.doors ?? []).forEach((door) => {
        const k = keyOf(door.x, door.y);
        visited.set(k, 1);
        queue.push({
          x: door.x,
          y: door.y,
          dist: 1,
          fromRoomId: currentRoom?.id
        });
      });

      // Uso de pasadizo secreto (consume 1 paso para llegar a la sala destino)
      if (currentRoom?.secretPassageTo && stepsRemaining >= 1) {
        const destRoom = board.rooms.find(
          (r) => r.id === currentRoom.secretPassageTo
        );
        if (destRoom) {
          const occupants = tokens.filter(
            (t) => t.inRoomId === destRoom.id && t.charId !== myCharId
          );
          const isOccupied = occupants.length > 0;
          if (!isOccupied || stepsRemaining === 1) {
            validTargets.add(`room:${destRoom.id}`);
          }

          if (stepsRemaining >= 2) {
            (destRoom.doors ?? []).forEach((door) => {
              const dk = keyOf(door.x, door.y);
              if (!visited.has(dk) || visited.get(dk)! > 2) {
                visited.set(dk, 2);
                queue.push({
                  x: door.x,
                  y: door.y,
                  dist: 2,
                  fromRoomId: destRoom.id
                });
              }
            });
          }
        }
      }
    } else {
      visited.set(keyOf(myToken.x, myToken.y), 0);
      queue.push({ x: myToken.x, y: myToken.y, dist: 0 });
    }

    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const currKey = keyOf(curr.x, curr.y);

      if (curr.dist > 0) {
        const isIntrigue = gridMeta.intrigueSet.has(currKey);
        if (curr.dist === stepsRemaining || isIntrigue) {
          validTargets.add(currKey);
        }
      }

      const adjacentRooms = gridMeta.doorToRooms.get(currKey);
      if (adjacentRooms && curr.dist + 1 <= stepsRemaining) {
        const enterCost = curr.dist + 1;

        adjacentRooms.forEach((roomId) => {
          if (roomId === curr.fromRoomId) return;

          if (roomId === board.pool.id) {
            validTargets.add(`room:${roomId}`);
            return;
          }

          const roomObj = board.rooms.find((r) => r.id === roomId);
          if (!roomObj) return;

          const occupants = tokens.filter(
            (t) => t.inRoomId === roomId && t.charId !== myCharId
          );
          const isOccupied = occupants.length > 0;

          if (!isOccupied || enterCost === stepsRemaining) {
            validTargets.add(`room:${roomId}`);
          }

          const doors = roomObj.doors ?? [];
          if (doors.length >= 2 && enterCost + 1 <= stepsRemaining) {
            const exitDist = enterCost + 1;
            doors.forEach((exitDoor) => {
              const exitKey = keyOf(exitDoor.x, exitDoor.y);
              if (exitKey === currKey) return;

              if (!visited.has(exitKey) || visited.get(exitKey)! > exitDist) {
                visited.set(exitKey, exitDist);
                queue.push({
                  x: exitDoor.x,
                  y: exitDoor.y,
                  dist: exitDist,
                  fromRoomId: roomId
                });
              }
            });
          }
        });
      }

      if (curr.dist >= stepsRemaining) continue;

      for (const [dx, dy] of dirs) {
        const nx = curr.x + dx;
        const ny = curr.y + dy;
        if (nx < 0 || ny < 0 || nx >= board.cols || ny >= board.rows) continue;

        const nk = keyOf(nx, ny);
        if (gridMeta.insideRoom.has(nk)) continue;
        if (gridMeta.blockedSet.has(nk)) continue;

        const nextDist = curr.dist + 1;
        if (!visited.has(nk) || visited.get(nk)! > nextDist) {
          visited.set(nk, nextDist);
          queue.push({ x: nx, y: ny, dist: nextDist });
        }
      }
    }

    return validTargets;
  }, [
    turnPhase,
    stepsRemaining,
    myToken,
    tokens,
    myCharId,
    board,
    gridMeta,
    isEliminated
  ]);

  const handleRollTurnDice = () => {
    if (turnPhase !== 'READY_TO_ROLL' || isEliminated) return;

    const d1 = rollFairDie();
    const d2 = rollFairDie();
    const total = d1 + d2;

    setDiceValues([d1, d2]);
    setRollCount((c) => c + 1);
    setTurnPhase('ROLLING');
    setActiveDrawer('none');

    // 1. Giro 3D de 2 segundos aterrizando en [d1, d2] en el centro
    setTimeout(() => {
      setTurnPhase('SHOWING_RESULT');

      // 2. Pausa breve mostrando el resultado detenido en el centro antes de volver a la esquina
      setTimeout(() => {
        setStepsRemaining(total);
        setTurnPhase('MOVING');
        setCameraMode('follow');

        const gotIntrigue = d1 === 1;
        setMessages((prev) => [
          ...prev,
          {
            id: createId(),
            sender: 'Mesa',
            text: `${identity?.name ?? myChar.name} sacó ${total} pasos${gotIntrigue ? ' y símbolo ? de Intriga' : ''
              }.`,
            system: true
          }
        ]);

        if (gotIntrigue) {
          triggerIntrigueDraw();
        }
      }, 550);
    }, 2000);
  };

  // Clic en una habitación o Piscina iluminada
  const handleEnterRoom = (targetRoomId: string) => {
    if (!reachableTiles.has(`room:${targetRoomId}`) || isEliminated) return;
    setCameraMode('follow');

    if (targetRoomId === board.pool.id) {
      const cx = board.pool.x + Math.floor(board.pool.w / 2);
      const cy = board.pool.y + Math.floor(board.pool.h / 2);
      setTokens((prev) =>
        prev.map((t) =>
          t.charId === myCharId
            ? { ...t, x: cx, y: cy, inRoomId: board.pool.id }
            : t
        )
      );
      setStepsRemaining(0);
      setTurnPhase('TURN_DONE');
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: `¡${myChar.name} entró a la Piscina! Debe formular su acusación final.`,
          system: true
        }
      ]);
      setPoolAccusationOpen(true);
      return;
    }

    const room = board.rooms.find((r) => r.id === targetRoomId);
    if (!room) return;

    const currentRoom = myToken?.inRoomId
      ? board.rooms.find((r) => r.id === myToken.inRoomId)
      : null;
    const usedSecretPassage = currentRoom?.secretPassageTo === room.id;

    const roomLabel = formatRoomName(room);
    const occupantsBefore = tokens.filter(
      (t) => t.inRoomId === room.id && t.charId !== myCharId
    );
    const cx = room.x + Math.floor(room.w / 2);
    const cy = room.y + Math.floor(room.h / 2);

    setTokens((prev) =>
      prev.map((t) =>
        t.charId === myCharId ? { ...t, x: cx, y: cy, inRoomId: room.id } : t
      )
    );
    setStepsRemaining(0);
    setTurnPhase('TURN_DONE');

    if (occupantsBefore.length > 0) {
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: `${myChar.name} entró a ${roomLabel} con pasos exactos (habitación ocupada: no inicia rumor).`,
          system: true
        }
      ]);
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: usedSecretPassage
            ? `${myChar.name} usó el pasadizo secreto (-1 paso) hacia ${roomLabel} y prepara un rumor.`
            : `${myChar.name} entró a ${roomLabel} y prepara un rumor.`,
          system: true
        }
      ]);
      setRumorModalRoomId(room.id);
    }
  };

  // Clic en una casilla de pasillo iluminada
  const handleCellClick = (x: number, y: number) => {
    const k = keyOf(x, y);
    if (!reachableTiles.has(k) || isEliminated) return;

    const isIntrigue = gridMeta.intrigueSet.has(k);
    const isDoorway = gridMeta.doorToRooms.has(k);
    setCameraMode('follow');

    setTokens((prev) =>
      prev.map((t) =>
        t.charId === myCharId ? { ...t, x, y, inRoomId: null } : t
      )
    );
    setStepsRemaining(0);
    setTurnPhase('TURN_DONE');

    if (isIntrigue) {
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: `${myChar.name} se detuvo en una casilla de Intriga (?) y roba una carta.`,
          system: true
        }
      ]);
      triggerIntrigueDraw();
    } else if (isDoorway) {
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: `${myChar.name} quedó en la entrada de la habitación.`,
          system: true
        }
      ]);
    }
  };

  // Botón HUD para usar el pasadizo secreto consumiendo 1 paso
  const handleUseSecretPassage = () => {
    if (
      turnPhase !== 'MOVING' ||
      stepsRemaining < 1 ||
      !myToken?.inRoomId ||
      isEliminated
    ) {
      return;
    }
    const currentRoom = board.rooms.find((r) => r.id === myToken.inRoomId);
    if (!currentRoom?.secretPassageTo) return;
    const destRoom = board.rooms.find(
      (r) => r.id === currentRoom.secretPassageTo
    );
    if (!destRoom) return;

    const remainingAfterPassage = stepsRemaining - 1;
    const occupantsBefore = tokens.filter(
      (t) => t.inRoomId === destRoom.id && t.charId !== myCharId
    );
    const isOccupied = occupantsBefore.length > 0;
    const cx = destRoom.x + Math.floor(destRoom.w / 2);
    const cy = destRoom.y + Math.floor(destRoom.h / 2);

    setCameraMode('follow');
    setTokens((prev) =>
      prev.map((t) =>
        t.charId === myCharId
          ? { ...t, x: cx, y: cy, inRoomId: destRoom.id }
          : t
      )
    );

    if (remainingAfterPassage === 0) {
      setStepsRemaining(0);
      setTurnPhase('TURN_DONE');
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: `${myChar.name} usó su último paso para cruzar el pasadizo hacia ${formatRoomName(destRoom)}.`,
          system: true
        }
      ]);
      if (!isOccupied) {
        setRumorModalRoomId(destRoom.id);
      }
    } else {
      setStepsRemaining(remainingAfterPassage);
      setMessages((prev) => [
        ...prev,
        {
          id: createId(),
          sender: 'Mesa',
          text: `${myChar.name} cruzó el pasadizo hacia ${formatRoomName(destRoom)} (-1 paso). Le quedan ${remainingAfterPassage} pasos.`,
          system: true
        }
      ]);
    }
  };

  // Permite iniciar rumor en la habitación actual sacrificando los pasos restantes (solo si está vacía)
  const handleInitiateRumorNow = () => {
    if (turnPhase !== 'MOVING' || !myToken?.inRoomId || isEliminated) return;
    const room = board.rooms.find((r) => r.id === myToken.inRoomId);
    if (!room) return;

    const occupants = tokens.filter(
      (t) => t.inRoomId === room.id && t.charId !== myCharId
    );
    if (occupants.length > 0) return;

    setStepsRemaining(0);
    setTurnPhase('TURN_DONE');
    setRumorModalRoomId(room.id);
  };

  const handleSubmitRumor = () => {
    if (!rumorModalRoomId) return;
    const roomObj = board.rooms.find((r) => r.id === rumorModalRoomId);
    const suspectObj = CHARACTERS.find((c) => c.id === rumorSuspect);

    if (roomObj) {
      const cx = roomObj.x + Math.floor(roomObj.w / 2);
      const cy = roomObj.y + Math.floor(roomObj.h / 2);
      setTokens((prev) =>
        prev.map((t) =>
          t.charId === rumorSuspect
            ? { ...t, x: cx, y: cy, inRoomId: rumorModalRoomId }
            : t
        )
      );
    }

    setMessages((prev) => [
      ...prev,
      {
        id: createId(),
        sender: identity?.name ?? myChar.name,
        text: `🔍 Rumor en ${roomObj ? formatRoomName(roomObj) : ''}: ${suspectObj?.name
          } con ${rumorWeapon}.`
      }
    ]);

    setRumorModalRoomId(null);
    setRumorResponseState({
      active: true,
      resultText: null
    });

    setTimeout(() => {
      setRumorResponseState({
        active: false,
        resultText:
          'Ningún sospechoso pudo desmentir tu rumor (en sala multijugador aquí se muestra la carta revelada en privado).'
      });
    }, 1800);
  };

  const handleSubmitAccusation = () => {
    const isCorrect =
      accuseSuspect === confidentialEnvelope.suspect &&
      accuseWeapon === confidentialEnvelope.weapon &&
      accuseRoom === confidentialEnvelope.room;

    setPoolAccusationOpen(false);

    if (isCorrect) {
      setMatchOutcome('WON');
    } else {
      setIsEliminated(true);
      setMyIntrigueHand([]);
      setMatchOutcome('ELIMINATED');
    }
  };

  const handleNextDemoTurn = () => {
    setDiceValues([null, null]);
    setStepsRemaining(0);
    setTurnPhase('READY_TO_ROLL');
    setCameraMode('follow');
  };

  const toggleCameraMode = () => {
    if (cameraMode === 'follow') {
      setCameraMode('overview');
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else {
      setCameraMode('follow');
      if (myToken) {
        focusOnCoords(myToken.x, myToken.y);
      }
    }
  };

  const cycleNoteCell = (itemKey: string) => {
    const order = ['', 'X', '?', '!'];
    setNotesState((prev) => {
      const current = prev[itemKey] ?? '';
      const next = order[(order.indexOf(current) + 1) % order.length];
      return { ...prev, [itemKey]: next };
    });
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    setMessages((prev) => [
      ...prev,
      {
        id: createId(),
        sender: identity?.name ?? myChar.name,
        text: clean
      }
    ]);
    setChatInput('');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const btn = (e.target as HTMLElement).closest('button');
    if (btn && !btn.disabled) return;
    if ((e.target as HTMLElement).closest('.board-room-box--reachable')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved && (Math.abs(dx) > 4 || Math.abs(dy) > 4)) {
      dragRef.current.moved = true;
      setCameraMode('overview');
    }
    setPan({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (
      dragRef.current.dragging &&
      e.currentTarget.hasPointerCapture(e.pointerId)
    ) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current.dragging = false;
    setIsDragging(false);
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLElement>) => {
    const step = e.deltaY < 0 ? 0.14 : -0.14;
    setCameraMode('overview');
    setZoom((z) => Math.min(2.4, Math.max(0.85, +(z + step).toFixed(2))));
  };

  const currentRoomObj = myToken?.inRoomId
    ? board.rooms.find((r) => r.id === myToken.inRoomId)
    : null;

  const isCurrentRoomEmpty =
    Boolean(currentRoomObj) &&
    tokens.filter(
      (t) => t.inRoomId === currentRoomObj!.id && t.charId !== myCharId
    ).length === 0;

  const isDiceCentered =
    turnPhase === 'READY_TO_ROLL' ||
    turnPhase === 'ROLLING' ||
    turnPhase === 'SHOWING_RESULT';

  return (
    <main className="game-page" translate="no">
      <header className="game-topbar">
        <button
          type="button"
          className="game-exit-btn"
          onClick={() => navigate(`/lobby/${roomCode}`)}
          title="Volver al Lobby"
        >
          <ArrowLeft size={16} />
          <span>Sala {roomCode}</span>
        </button>

        <div className="game-status-pill">
          <span className={`game-status-dot char-bg--${myChar.id}`} />
          <span className="game-status-text">
            {isEliminated && <span>Eliminado • Respondiendo rumores</span>}
            {!isEliminated && turnPhase === 'READY_TO_ROLL' && (
              <span>Tu turno ({myChar.name}) • Toca los dados</span>
            )}
            {!isEliminated && turnPhase === 'ROLLING' && (
              <span>Lanzando dados...</span>
            )}
            {!isEliminated && turnPhase === 'SHOWING_RESULT' && (
              <span>
                Resultado: {(diceValues[0] ?? 0) + (diceValues[1] ?? 0)}
              </span>
            )}
            {!isEliminated && turnPhase === 'MOVING' && (
              <span className="game-status-text">
                <Footprints size={14} />
                <span>{stepsRemaining} pasos disponibles</span>
              </span>
            )}
            {!isEliminated && turnPhase === 'TURN_DONE' && (
              <span>Movimiento finalizado</span>
            )}
          </span>

          {!isEliminated &&
            turnPhase === 'MOVING' &&
            currentRoomObj &&
            isCurrentRoomEmpty && (
              <button
                type="button"
                className="game-rumor-now-btn"
                onClick={handleInitiateRumorNow}
              >
                Iniciar Rumor aquí
              </button>
            )}

          {!isEliminated && turnPhase === 'TURN_DONE' && (
            <button
              type="button"
              className="game-next-turn-btn"
              onClick={handleNextDemoTurn}
            >
              Siguiente Turno
            </button>
          )}
        </div>

        <div className="game-zoom-controls">
          <button
            type="button"
            className="game-zoom-btn"
            onClick={() => {
              setCameraMode('overview');
              setZoom((z) => Math.max(0.85, +(z - 0.15).toFixed(2)));
            }}
            aria-label="Alejar tablero"
          >
            <ZoomOut size={15} />
          </button>
          <span className="game-zoom-label">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="game-zoom-btn"
            onClick={() => {
              setCameraMode('overview');
              setZoom((z) => Math.min(2.4, +(z + 0.15).toFixed(2)));
            }}
            aria-label="Acercar tablero"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            className="game-zoom-btn"
            onClick={() => {
              setCameraMode('follow');
              if (myToken) {
                focusOnCoords(myToken.x, myToken.y);
              }
            }}
            aria-label="Centrar en mi ficha"
            title="Centrar en mi ficha"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      </header>

      <aside className="hud-time-deck" aria-label="Mazo de Tiempo">
        <div className="hud-time-card">
          <Clock size={18} className="hud-time-icon" />
          <span className="hud-time-label">TIEMPO</span>
          <strong className="hud-time-count">{timeRevealed}/8</strong>
        </div>
      </aside>

      <div
        className={`hud-dice-dock ${isDiceCentered ? 'hud-dice-dock--center' : 'hud-dice-dock--corner'
          }`}
      >
        <button
          type="button"
          className={`hud-dice-trigger ${turnPhase === 'READY_TO_ROLL' && !isEliminated
              ? 'hud-dice-trigger--active'
              : ''
            }`}
          onClick={handleRollTurnDice}
          disabled={turnPhase !== 'READY_TO_ROLL' || isEliminated}
        >
          <div className="hud-dice-pair">
            <Dice3D
              value={diceValues[0]}
              rolling={turnPhase === 'ROLLING'}
              intrigueOnOne
              size={isDiceCentered ? 'md' : 'sm'}
              dieIndex={0}
              rollCount={rollCount}
            />
            <Dice3D
              value={diceValues[1]}
              rolling={turnPhase === 'ROLLING'}
              size={isDiceCentered ? 'md' : 'sm'}
              dieIndex={1}
              rollCount={rollCount}
            />
          </div>
          {turnPhase === 'READY_TO_ROLL' && !isEliminated && (
            <span className="hud-dice-prompt">Toca para lanzar</span>
          )}
        </button>

        {turnPhase === 'MOVING' &&
          stepsRemaining >= 1 &&
          !isEliminated &&
          currentRoomObj?.secretPassageTo && (
            <button
              type="button"
              className="hud-passage-btn"
              onClick={handleUseSecretPassage}
            >
              Pasadizo Secreto (-1 paso)
            </button>
          )}
      </div>

      <aside className="hud-intrigue-dock">
        <button
          type="button"
          className={`hud-deck-card hud-deck-card--intrigue ${activeDrawer === 'intrigue' ? 'hud-deck-card--open' : ''
            }`}
          onClick={() =>
            setActiveDrawer((d) => (d === 'intrigue' ? 'none' : 'intrigue'))
          }
        >
          <Sparkles size={18} />
          <span className="hud-deck-title">INTRIGA</span>
          <span className="hud-deck-badge">{myIntrigueHand.length}</span>
        </button>
      </aside>

      <button
        type="button"
        className="hud-camera-pill"
        onClick={toggleCameraMode}
        title={
          cameraMode === 'follow'
            ? 'Ver tablero completo'
            : 'Enfocar mi ficha'
        }
      >
        {cameraMode === 'follow' ? (
          <>
            <Maximize2 size={13} />
            <span>Mapa</span>
          </>
        ) : (
          <>
            <Crosshair size={13} />
            <span>Mi Ficha</span>
          </>
        )}
      </button>

      <section
        className={`board-viewport ${isDragging ? 'board-viewport--dragging' : ''
          }`}
        onWheel={handleWheelZoom}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <style ref={dynamicStyleRef} />

        <div
          ref={boardCanvasRef}
          className="board-canvas board-canvas--dynamic"
        >
          {/* 1. Cuadrícula base de pasillos */}
          <div className="board-grid board-grid--dynamic">
            {Array.from({ length: board.rows }, (_, y) =>
              Array.from({ length: board.cols }, (_, x) => {
                const k = keyOf(x, y);
                const isInside = gridMeta.insideRoom.has(k);
                const isBlocked = gridMeta.blockedSet.has(k);
                const isIntrigue = gridMeta.intrigueSet.has(k);
                const isDoor = gridMeta.doorToRooms.has(k);
                const startCharId = gridMeta.startMap.get(k);
                const isReachable = reachableTiles.has(k);

                return (
                  <button
                    key={k}
                    type="button"
                    disabled={!isReachable}
                    onClick={() => handleCellClick(x, y)}
                    className={[
                      'board-cell',
                      isInside ? 'board-cell--hidden' : '',
                      isBlocked ? 'board-cell--blocked' : '',
                      isIntrigue ? 'board-cell--intrigue' : '',
                      isDoor ? 'board-cell--door' : '',
                      isReachable ? 'board-cell--reachable' : ''
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-label={`Casilla ${x}, ${y}`}
                  >
                    {isIntrigue && !isInside && (
                      <svg
                        viewBox="0 0 64 64"
                        className="board-cell-intrigue-svg"
                        aria-label="Casilla de Intriga"
                      >
                        <path d="M21 23c1.5-6.5 7.5-10.5 14.5-10 7.2.5 12.2 5.4 11.8 11.6-.4 5.4-4.2 8.4-8.8 11.2-3.4 2-5.1 4.1-5.3 7.4h-6.6c-.2-4.8 1.9-8.3 6.3-11.1 3.7-2.4 6.2-4.4 6.4-7.8.2-3.1-2.1-5.5-5.6-5.7-3.4-.2-6.1 1.7-7 5.2L21 23z" />
                        <polygon points="26,51 35,48 33,55 24,57" />
                      </svg>
                    )}
                    {startCharId && !isInside && (
                      <span
                        className={`board-start-dot char-bg--${startCharId}`}
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* 2. Habitaciones poligonales con mobiliario cenital */}
          {(board.rooms ?? []).map((room) => {
            const targetRoom = room.secretPassageTo
              ? board.rooms.find((r) => r.id === room.secretPassageTo)
              : null;
            const isRoomReachable = reachableTiles.has(`room:${room.id}`);
            const isPassageDest =
              currentRoomObj?.secretPassageTo === room.id && isRoomReachable;

            return (
              <div
                key={room.id}
                onClick={() => isRoomReachable && handleEnterRoom(room.id)}
                className={`board-room-box board-room--${room.id} ${isRoomReachable ? 'board-room-box--reachable' : ''
                  }`}
              >
                <RoomFurniture theme={room.theme} />

                <div className="board-room-content">
                  <div className="board-room-plaque">
                    <span className="board-room-name">
                      {formatRoomName(room)}
                    </span>
                  </div>
                  {isRoomReachable && (
                    <span className="board-room-enter-badge">
                      {isPassageDest ? 'Pasadizo (-1 paso)' : 'Entrar'}
                    </span>
                  )}
                  {targetRoom && (
                    <span className="board-room-passage">
                      ⇄ {formatRoomName(targetRoom)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* 3. Piscina Central */}
          <div
            onClick={() =>
              reachableTiles.has(`room:${board.pool.id}`) &&
              handleEnterRoom(board.pool.id)
            }
            className={`board-room-box board-room-box--pool board-pool--dynamic ${reachableTiles.has(`room:${board.pool.id}`)
                ? 'board-room-box--reachable'
                : ''
              }`}
          >
            <RoomFurniture theme="pool" />
            <div className="board-room-content">
              <span className="board-pool-logo">CLUEDO</span>
              {reachableTiles.has(`room:${board.pool.id}`) && (
                <span className="board-room-enter-badge">Entrar a Acusar</span>
              )}
            </div>
          </div>

          {/* 4. Muros perimetrales SVG exactos y aberturas de puertas */}
          <svg
            className="board-walls-overlay"
            viewBox={`0 0 ${board.cols} ${board.rows}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {(board.rooms ?? []).map((room) => (
              <polygon
                key={`wall-${room.id}`}
                className="board-room-wall-poly"
                points={getBoxPolygon(room)
                  .map(([gx, gy]) => `${gx},${gy}`)
                  .join(' ')}
              />
            ))}
            <polygon
              className="board-pool-wall-poly"
              points={getBoxPolygon(board.pool)
                .map(([gx, gy]) => `${gx},${gy}`)
                .join(' ')}
            />
          </svg>

          {(board.rooms ?? []).map((room) =>
            (room.doors ?? []).map((_, idx) => (
              <span
                key={`door-${room.id}-${idx}`}
                className={`board-room-door-gap board-door--${room.id}-${idx}`}
              />
            ))
          )}
          {(board.pool.doors ?? []).map((_, idx) => (
            <span
              key={`pool-door-${idx}`}
              className={`board-room-door-gap board-pool-door--${idx}`}
            />
          ))}

          {/* 5. Las 8 Fichas de Sospechosos */}
          {tokens.map((tok) => {
            const char = CHARACTERS.find((c) => c.id === tok.charId);
            if (!char) return null;
            const isMine = tok.charId === myCharId;

            return (
              <div
                key={tok.charId}
                className={[
                  'board-token',
                  `board-token--${tok.charId}`,
                  isMine ? 'board-token--mine' : '',
                  isMine ? 'board-token--active-turn' : ''
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={char.name}
              >
                <span className={`board-token-piece char-bg--${char.id}`}>
                  <span className="board-token-collar" />
                  <span className="board-token-cap" />
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="hud-bottom-dock">
        <button
          type="button"
          className={`hud-side-btn ${activeDrawer === 'notes' ? 'hud-side-btn--active' : ''
            }`}
          onClick={() =>
            setActiveDrawer((d) => (d === 'notes' ? 'none' : 'notes'))
          }
        >
          <BookOpen size={18} />
          <span>Bloc de Notas</span>
        </button>

        <button
          type="button"
          className={`hud-rumors-card ${activeDrawer === 'rumors' ? 'hud-rumors-card--open' : ''
            }`}
          onClick={() =>
            setActiveDrawer((d) => (d === 'rumors' ? 'none' : 'rumors'))
          }
        >
          <span className="hud-rumors-eyebrow">PISTAS PRIVADAS</span>
          <strong className="hud-rumors-title">
            RUMORES ({INITIAL_CLUE_CARDS.length})
          </strong>
        </button>

        <button
          type="button"
          className={`hud-side-btn ${activeDrawer === 'chat' ? 'hud-side-btn--active' : ''
            }`}
          onClick={() =>
            setActiveDrawer((d) => (d === 'chat' ? 'none' : 'chat'))
          }
        >
          <MessageSquare size={18} />
          <span>Chat</span>
        </button>
      </footer>

      {/* Drawer: Bloc de Notas */}
      {activeDrawer === 'notes' && (
        <div className="game-drawer game-drawer--paper">
          <div className="game-drawer-header">
            <div>
              <h2 className="game-drawer-title">Libreta de Detective</h2>
              <p className="game-drawer-sub">
                Registro 100% manual • Toca una casilla para marcar (X / ? / !)
              </p>
            </div>
            <button
              type="button"
              className="game-drawer-close"
              onClick={() => setActiveDrawer('none')}
            >
              <X size={18} />
            </button>
          </div>

          <div className="notes-scroll">
            <div className="notes-group">
              <h3 className="notes-group-title">Sospechosos</h3>
              {CHARACTERS.map((c) => {
                const k = `char-${c.id}`;
                return (
                  <button
                    key={k}
                    type="button"
                    className="notes-row"
                    onClick={() => cycleNoteCell(k)}
                  >
                    <span>{c.name}</span>
                    <span className="notes-mark">{notesState[k] ?? ''}</span>
                  </button>
                );
              })}
            </div>

            <div className="notes-group">
              <h3 className="notes-group-title">Armas</h3>
              {WEAPONS.map((w) => {
                const k = `weapon-${w}`;
                return (
                  <button
                    key={k}
                    type="button"
                    className="notes-row"
                    onClick={() => cycleNoteCell(k)}
                  >
                    <span>{w}</span>
                    <span className="notes-mark">{notesState[k] ?? ''}</span>
                  </button>
                );
              })}
            </div>

            <div className="notes-group">
              <h3 className="notes-group-title">
                Habitaciones ({mapMeta.name})
              </h3>
              {(board.rooms ?? []).map((r) => {
                const k = `room-${r.id}`;
                return (
                  <button
                    key={k}
                    type="button"
                    className="notes-row"
                    onClick={() => cycleNoteCell(k)}
                  >
                    <span>{formatRoomName(r)}</span>
                    <span className="notes-mark">{notesState[k] ?? ''}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Drawer: Cartas de Rumor */}
      {activeDrawer === 'rumors' && (
        <div className="game-drawer">
          <div className="game-drawer-header">
            <div>
              <h2 className="game-drawer-title">Tus Cartas de Rumor</h2>
              <p className="game-drawer-sub">
                Solo tú puedes ver estas pistas (anótalas manualmente en tu bloc)
              </p>
            </div>
            <button
              type="button"
              className="game-drawer-close"
              onClick={() => setActiveDrawer('none')}
            >
              <X size={18} />
            </button>
          </div>
          <div className="hand-cards-grid">
            {INITIAL_CLUE_CARDS.map((card) => (
              <div key={card.id} className="clue-hand-card">
                <span className="clue-hand-cat">{card.category}</span>
                <strong className="clue-hand-name">{card.name}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Drawer: Cartas de Intriga */}
      {activeDrawer === 'intrigue' && (
        <div className="game-drawer">
          <div className="game-drawer-header">
            <div>
              <h2 className="game-drawer-title">Cartas de Intriga en Mano</h2>
              <p className="game-drawer-sub">
                Se iluminan únicamente en su ventana de activación válida
              </p>
            </div>
            <button
              type="button"
              className="game-drawer-close"
              onClick={() => setActiveDrawer('none')}
            >
              <X size={18} />
            </button>
          </div>
          {myIntrigueHand.length === 0 ? (
            <p className="game-drawer-sub">
              Aún no tienes cartas de acción. Caen al sacar ? en el dado o pisar
              una casilla ?.
            </p>
          ) : (
            <div className="hand-cards-grid">
              {myIntrigueHand.map((card) => (
                <div key={card.id} className="intrigue-hand-card">
                  <strong className="intrigue-hand-title">{card.title}</strong>
                  <span className="intrigue-hand-timing">{card.timing}</span>
                  <span className="intrigue-hand-timing">
                    {card.description}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Drawer: Chat */}
      {activeDrawer === 'chat' && (
        <div className="game-drawer game-drawer--chat">
          <div className="game-drawer-header">
            <h2 className="game-drawer-title">Bitácora y Chat de Sala</h2>
            <button
              type="button"
              className="game-drawer-close"
              onClick={() => setActiveDrawer('none')}
            >
              <X size={18} />
            </button>
          </div>
          <div className="chat-messages">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`chat-msg ${m.system ? 'chat-msg--system' : ''}`}
              >
                <strong>{m.sender}: </strong>
                <span>{m.text}</span>
              </div>
            ))}
          </div>
          <form className="chat-form" onSubmit={handleSendChat}>
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Escribe a la sala..."
              className="chat-input"
              maxLength={140}
            />
            <button type="submit" className="chat-send-btn" aria-label="Enviar">
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {/* Modal 1: Formular Rumor */}
      {rumorModalRoomId && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card">
            <h3 className="game-modal-title">Formular Rumor</h3>
            <p className="game-modal-sub">
              Habitación:{' '}
              <strong>
                {(() => {
                  const r = board.rooms.find(
                    (rm) => rm.id === rumorModalRoomId
                  );
                  return r ? formatRoomName(r) : '';
                })()}
              </strong>
            </p>

            <label className="game-modal-label">
              Sospechoso (será arrastrado aquí)
            </label>
            <select
              value={rumorSuspect}
              onChange={(e) => setRumorSuspect(e.target.value)}
              className="game-modal-select"
            >
              {CHARACTERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <label className="game-modal-label">Arma</label>
            <select
              value={rumorWeapon}
              onChange={(e) => setRumorWeapon(e.target.value)}
              className="game-modal-select"
            >
              {WEAPONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>

            <div className="game-modal-actions">
              <button
                type="button"
                onClick={handleSubmitRumor}
                className="game-modal-btn game-modal-btn--primary"
              >
                Declarar Rumor
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Resolución de Rumor */}
      {rumorResponseState && (
        <div
          className="game-modal-backdrop"
          onClick={() =>
            !rumorResponseState.active && setRumorResponseState(null)
          }
        >
          <div
            className="game-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="game-modal-title">Resolución de Rumor</h3>
            <p className="game-modal-sub">
              {rumorResponseState.active
                ? 'Consultando pistas de los demás jugadores...'
                : rumorResponseState.resultText}
            </p>
            {!rumorResponseState.active && (
              <button
                type="button"
                onClick={() => setRumorResponseState(null)}
                className="game-modal-btn game-modal-btn--primary"
              >
                Continuar
              </button>
            )}
          </div>
        </div>
      )}

      {/* Modal 2: Acusación Final en la Piscina */}
      {poolAccusationOpen && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card game-modal-card--danger">
            <h3 className="game-modal-title">Acusación Final (Piscina)</h3>
            <p className="game-modal-sub">
              Punto de no retorno: si aciertas ganas la partida; si fallas
              quedas eliminado pero conservas tus pistas para responder rumores.
            </p>

            <label className="game-modal-label">Culpable</label>
            <select
              value={accuseSuspect}
              onChange={(e) => setAccuseSuspect(e.target.value)}
              className="game-modal-select"
            >
              {CHARACTERS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <label className="game-modal-label">Arma homicida</label>
            <select
              value={accuseWeapon}
              onChange={(e) => setAccuseWeapon(e.target.value)}
              className="game-modal-select"
            >
              {WEAPONS.map((w) => (
                <option key={w} value={w}>
                  {w}
                </option>
              ))}
            </select>

            <label className="game-modal-label">Escena del crimen</label>
            <select
              value={accuseRoom}
              onChange={(e) => setAccuseRoom(e.target.value)}
              className="game-modal-select"
            >
              {board.rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {formatRoomName(r)}
                </option>
              ))}
            </select>

            <div className="game-modal-actions">
              <button
                type="button"
                onClick={handleSubmitAccusation}
                className="game-modal-btn game-modal-btn--danger"
              >
                Abrir Sobre Confidencial
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal 3: Abanico de Cartas de Intriga */}
      {intrigueFanOpen && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card">
            <h3 className="game-modal-title">Roba una Carta de Intriga</h3>
            <p className="game-modal-sub">
              Quedan {intrigueDeck.length} cartas en el mazo (incluye cartas de
              Tiempo).
            </p>

            {!revealedDrawnCard ? (
              <div className="intrigue-fan-row">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={handlePickFanCard}
                    className={`intrigue-fan-card intrigue-fan-card--${idx}`}
                  >
                    ?
                  </button>
                ))}
              </div>
            ) : (
              <div
                className={`intrigue-revealed-box ${revealedDrawnCard.type === 'TIME'
                    ? 'intrigue-revealed-box--time'
                    : ''
                  }`}
              >
                <span className="intrigue-revealed-tag">
                  {revealedDrawnCard.timing}
                </span>
                <h4>{revealedDrawnCard.title}</h4>
                <p>{revealedDrawnCard.description}</p>
                <button
                  type="button"
                  onClick={() => setIntrigueFanOpen(false)}
                  className="game-modal-btn game-modal-btn--primary"
                >
                  Aceptar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal 4: Resultado de Victoria o Eliminación */}
      {matchOutcome && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card">
            <h3 className="game-modal-title">
              {matchOutcome === 'WON'
                ? '🏆 ¡Caso Resuelto!'
                : '💀 Has quedado eliminado'}
            </h3>
            <p className="game-modal-sub">
              {matchOutcome === 'WON'
                ? 'Tu acusación coincide exactamente con el sobre confidencial.'
                : 'Tus cartas de intriga sin usar fueron descartadas. Conservas tus pistas privadas para seguir respondiendo rumores.'}
            </p>
            <button
              type="button"
              onClick={() => setMatchOutcome(null)}
              className="game-modal-btn game-modal-btn--primary"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </main>
  );
}