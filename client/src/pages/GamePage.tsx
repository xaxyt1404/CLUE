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
import { CHARACTERS, MAP_OPTIONS } from '../types/game';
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

const WEAPON_LIST = [
  'Candelabro',
  'Cuchillo',
  'Cuerda',
  'Llave Inglesa',
  'Pistola',
  'Tubería de Plomo',
  'Veneno',
  'Trofeo',
  'Hacha'
];

const INITIAL_CLUE_CARDS = [
  { id: 'c1', category: 'Sospechoso', name: 'Coronel Mostaza' },
  { id: 'c2', category: 'Arma', name: 'Candelabro' },
  { id: 'c3', category: 'Habitación', name: 'Teatro' }
];

const INITIAL_INTRIGUE_CARDS = [
  {
    id: 'i1',
    title: 'Suma +6 al número de tus dados',
    timing: 'Justo al detenerse tus dados',
    playable: false
  },
  {
    id: 'i2',
    title: 'Mueve cualquier jugador al inicio',
    timing: 'Fuera de rumores o acusaciones',
    playable: true
  }
];

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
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
    'READY_TO_ROLL' | 'ROLLING' | 'MOVING' | 'TURN_DONE'
  >('READY_TO_ROLL');
  const [diceValues, setDiceValues] = useState<[number | null, number | null]>([
    null,
    null
  ]);
  const [stepsRemaining, setStepsRemaining] = useState<number>(0);
  const [timeCardsCount] = useState<number>(0);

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
    const doorToRoom = new Map<string, string>();
    const startMap = new Map<string, string>();

    (board.rooms ?? []).forEach((room) => {
      getBoxRects(room).forEach((rect) => {
        for (let rx = rect.x; rx < rect.x + rect.w; rx++) {
          for (let ry = rect.y; ry < rect.y + rect.h; ry++) {
            insideRoom.add(keyOf(rx, ry));
          }
        }
      });
      (room.doors ?? []).forEach((d) => {
        doorToRoom.set(keyOf(d.x, d.y), room.id);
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
      doorToRoom.set(keyOf(d.x, d.y), board.pool.id);
    });

    (board.blockedTiles ?? []).forEach((b) => blockedSet.add(keyOf(b.x, b.y)));
    (board.intrigueTiles ?? []).forEach((t) => intrigueSet.add(keyOf(t.x, t.y)));
    (board.startPositions ?? []).forEach((s) =>
      startMap.set(keyOf(s.x, s.y), s.charId)
    );

    return { insideRoom, blockedSet, intrigueSet, doorToRoom, startMap };
  }, [board]);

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
      rules.push(
        `.board-token--${tok.charId} { left: ${(tok.x / board.cols) * 100}%; top: ${(tok.y / board.rows) * 100}%; width: ${(1 / board.cols) * 100}%; height: ${(1 / board.rows) * 100}%; }`
      );
    });

    return rules.join('\n');
  }, [board, pan.x, pan.y, zoom, tokens, cameraMode, isDragging]);

  useEffect(() => {
    if (dynamicStyleRef.current) {
      dynamicStyleRef.current.textContent = dynamicBoardCss;
    }
  }, [dynamicBoardCss]);

  const reachableTiles = useMemo(() => {
    if (turnPhase !== 'MOVING' || stepsRemaining <= 0 || !myToken) {
      return new Set<string>();
    }

    const occupiedHallway = new Set<string>();
    tokens.forEach((t) => {
      if (t.charId !== myCharId && !t.inRoomId) {
        occupiedHallway.add(keyOf(t.x, t.y));
      }
    });

    const validTargets = new Set<string>();
    const visited = new Map<string, number>();
    const queue: { x: number; y: number; dist: number }[] = [];

    if (myToken.inRoomId) {
      if (myToken.inRoomId === board.pool.id) return validTargets;
      const currentRoom = board.rooms.find((r) => r.id === myToken.inRoomId);
      (currentRoom?.doors ?? []).forEach((door) => {
        const k = keyOf(door.x, door.y);
        if (!occupiedHallway.has(k)) {
          visited.set(k, 1);
          queue.push({ x: door.x, y: door.y, dist: 1 });
        }
      });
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
        const doorTarget = gridMeta.doorToRoom.get(currKey);
        if (
          curr.dist === stepsRemaining ||
          isIntrigue ||
          Boolean(doorTarget)
        ) {
          validTargets.add(currKey);
        }
      }

      if (curr.dist >= stepsRemaining) continue;

      for (const [dx, dy] of dirs) {
        const nx = curr.x + dx;
        const ny = curr.y + dy;
        if (nx < 0 || ny < 0 || nx >= board.cols || ny >= board.rows) continue;

        const nk = keyOf(nx, ny);
        if (gridMeta.insideRoom.has(nk)) continue;
        if (gridMeta.blockedSet.has(nk)) continue;
        if (occupiedHallway.has(nk)) continue;

        const nextDist = curr.dist + 1;
        if (!visited.has(nk) || visited.get(nk)! > nextDist) {
          visited.set(nk, nextDist);
          queue.push({ x: nx, y: ny, dist: nextDist });
        }
      }
    }

    return validTargets;
  }, [turnPhase, stepsRemaining, myToken, tokens, myCharId, board, gridMeta]);

  const handleRollTurnDice = () => {
    if (turnPhase !== 'READY_TO_ROLL') return;
    setTurnPhase('ROLLING');
    setActiveDrawer('none');

    setTimeout(() => {
      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const total = d1 + d2;
      setDiceValues([d1, d2]);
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
    }, 2000);
  };

  const handleCellClick = (x: number, y: number) => {
    const k = keyOf(x, y);
    if (!reachableTiles.has(k)) return;

    const targetRoomId = gridMeta.doorToRoom.get(k);
    const isIntrigue = gridMeta.intrigueSet.has(k);
    setCameraMode('follow');

    if (targetRoomId) {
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
        return;
      }

      const room = board.rooms.find((r) => r.id === targetRoomId);
      if (room) {
        const roomLabel = formatRoomName(room);
        const occupants = tokens.filter((t) => t.inRoomId === room.id);
        const cx = room.x + Math.floor(room.w / 2);
        const cy = room.y + Math.floor(room.h / 2);
        setTokens((prev) =>
          prev.map((t) =>
            t.charId === myCharId
              ? { ...t, x: cx, y: cy, inRoomId: room.id }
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
            text:
              occupants.length > 0
                ? `${myChar.name} entró a ${roomLabel} (habitación ocupada: no inicia rumor).`
                : `${myChar.name} entró a ${roomLabel} y puede iniciar un rumor.`,
            system: true
          }
        ]);
        return;
      }
    }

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
    }
  };

  const handleUseSecretPassage = () => {
    if (turnPhase !== 'READY_TO_ROLL' || !myToken?.inRoomId) return;
    const currentRoom = board.rooms.find((r) => r.id === myToken.inRoomId);
    if (!currentRoom?.secretPassageTo) return;
    const destRoom = board.rooms.find(
      (r) => r.id === currentRoom.secretPassageTo
    );
    if (!destRoom) return;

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
    setTurnPhase('TURN_DONE');
    setMessages((prev) => [
      ...prev,
      {
        id: createId(),
        sender: 'Mesa',
        text: `${myChar.name} usó el pasadizo secreto hacia ${formatRoomName(destRoom)}.`,
        system: true
      }
    ]);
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

  const isDiceCentered =
    turnPhase === 'READY_TO_ROLL' || turnPhase === 'ROLLING';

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
            {turnPhase === 'READY_TO_ROLL' && (
              <span>Tu turno ({myChar.name}) • Toca los dados</span>
            )}
            {turnPhase === 'ROLLING' && <span>Lanzando dados...</span>}
            {turnPhase === 'MOVING' && (
              <span className="game-status-text">
                <Footprints size={14} />
                <span>{stepsRemaining} pasos disponibles</span>
              </span>
            )}
            {turnPhase === 'TURN_DONE' && <span>Movimiento finalizado</span>}
          </span>
          {turnPhase === 'TURN_DONE' && (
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
          <strong className="hud-time-count">{timeCardsCount}/8</strong>
        </div>
      </aside>

      <div
        className={`hud-dice-dock ${isDiceCentered ? 'hud-dice-dock--center' : 'hud-dice-dock--corner'
          }`}
      >
        <button
          type="button"
          className={`hud-dice-trigger ${turnPhase === 'READY_TO_ROLL' ? 'hud-dice-trigger--active' : ''
            }`}
          onClick={handleRollTurnDice}
          disabled={turnPhase !== 'READY_TO_ROLL'}
        >
          <div className="hud-dice-pair">
            <Dice3D
              value={diceValues[0]}
              rolling={turnPhase === 'ROLLING'}
              intrigueOnOne
              size={isDiceCentered ? 'md' : 'sm'}
              dieIndex={0}
            />
            <Dice3D
              value={diceValues[1]}
              rolling={turnPhase === 'ROLLING'}
              size={isDiceCentered ? 'md' : 'sm'}
              dieIndex={1}
            />
          </div>
          {turnPhase === 'READY_TO_ROLL' && (
            <span className="hud-dice-prompt">Toca para lanzar</span>
          )}
        </button>

        {turnPhase === 'READY_TO_ROLL' && currentRoomObj?.secretPassageTo && (
          <button
            type="button"
            className="hud-passage-btn"
            onClick={handleUseSecretPassage}
          >
            Usar Pasadizo Secreto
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
          <span className="hud-deck-badge">{INITIAL_INTRIGUE_CARDS.length}</span>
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
                const isDoor = gridMeta.doorToRoom.has(k);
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

            return (
              <div
                key={room.id}
                className={`board-room-box board-room--${room.id}`}
              >
                <RoomFurniture theme={room.theme} />

                <div className="board-room-content">
                  <div className="board-room-plaque">
                    <span className="board-room-name">
                      {formatRoomName(room)}
                    </span>
                  </div>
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
          <div className="board-room-box board-room-box--pool board-pool--dynamic">
            <RoomFurniture theme="pool" />
            <div className="board-room-content">
              <span className="board-pool-logo">CLUEDO</span>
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

          {/* 5. Las 8 Fichas de Sospechosos (peones físicos en vista cenital) */}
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
              {WEAPON_LIST.map((w) => {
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
          <div className="hand-cards-grid">
            {INITIAL_INTRIGUE_CARDS.map((card) => (
              <div
                key={card.id}
                className={`intrigue-hand-card ${card.playable ? 'intrigue-hand-card--playable' : ''
                  }`}
              >
                <strong className="intrigue-hand-title">{card.title}</strong>
                <span className="intrigue-hand-timing">{card.timing}</span>
                <button
                  type="button"
                  className="intrigue-use-btn"
                  disabled={!card.playable}
                >
                  {card.playable ? 'Activar Carta' : 'Fuera de ventana'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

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
    </main>
  );
}