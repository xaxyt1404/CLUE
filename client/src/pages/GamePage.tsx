import { useState, useMemo, useRef, useEffect } from 'react';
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
  Footprints
} from 'lucide-react';
import { CHARACTERS, MAP_OPTIONS } from '../types/game';
import { getBoardByMapId } from '../data/boards';
import { usePlayerIdentity } from '../hooks/usePlayerIdentity';
import { Dice3D } from '../components/Dice3D';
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

function pointInPolygon(
  x: number,
  y: number,
  polygon: { x: number; y: number }[]
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    const crosses =
      (a.y > y) !== (b.y > y) &&
      x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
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
    board.startPositions.map((sp) => ({
      charId: sp.charId,
      x: sp.x,
      y: sp.y,
      inRoomId:
        board.rooms.find((room) =>
          pointInPolygon(sp.x + 0.5, sp.y + 0.5, room.shape)
        )?.id ?? null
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

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });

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

  const gridMeta = useMemo(() => {
    const insideRoom = new Set<string>();
    const intrigueSet = new Set<string>();
    const doorToRoom = new Map<string, string>();
    const startMap = new Map<string, string>();
    const walkableSet = new Set<string>();

    board.rooms.forEach((room) => {
      for (let ry = 0; ry < board.rows; ry++) {
        for (let rx = 0; rx < board.cols; rx++) {
          if (pointInPolygon(rx + 0.5, ry + 0.5, room.shape)) {
            insideRoom.add(keyOf(rx, ry));
          }
        }
      }
      room.doors.forEach((d) => {
        doorToRoom.set(keyOf(d.x, d.y), room.id);
      });
    });

    for (let py = 0; py < board.rows; py++) {
      for (let px = 0; px < board.cols; px++) {
        if (pointInPolygon(px + 0.5, py + 0.5, board.pool.shape)) {
          insideRoom.add(keyOf(px, py));
        }
      }
    }
    board.pool.doors.forEach((d) => {
      doorToRoom.set(keyOf(d.x, d.y), board.pool.id);
    });

    board.walkableRows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '#') walkableSet.add(keyOf(x, y));
      }
    });
    board.rooms.forEach((room) =>
      room.doors.forEach((door) => walkableSet.add(keyOf(door.x, door.y)))
    );
    board.pool.doors.forEach((door) => walkableSet.add(keyOf(door.x, door.y)));
    board.intrigueTiles.forEach((t) => {
      intrigueSet.add(keyOf(t.x, t.y));
      walkableSet.add(keyOf(t.x, t.y));
    });
    board.startPositions.forEach((s) => {
      startMap.set(keyOf(s.x, s.y), s.charId);
      walkableSet.add(keyOf(s.x, s.y));
    });

    return { insideRoom, intrigueSet, doorToRoom, startMap, walkableSet };
  }, [board]);

  const dynamicBoardCss = useMemo(() => {
    const rules: string[] = [
      `.board-canvas--dynamic { aspect-ratio: ${board.cols} / ${board.rows}; transform: translate(${pan.x}px, ${pan.y}px) scale(${zoom}); }`,
      `.board-grid--dynamic { grid-template-columns: repeat(${board.cols}, 1fr); grid-template-rows: repeat(${board.rows}, 1fr); }`
    ];

    tokens.forEach((tok) => {
      rules.push(
        `.board-token--${tok.charId} { left: ${(tok.x / board.cols) * 100}%; top: ${(tok.y / board.rows) * 100}%; width: ${(1 / board.cols) * 100}%; height: ${(1 / board.rows) * 100}%; }`
      );
    });

    return rules.join('\n');
  }, [board, pan.x, pan.y, zoom, tokens]);

  useEffect(() => {
    if (dynamicStyleRef.current) {
      dynamicStyleRef.current.textContent = dynamicBoardCss;
    }
  }, [dynamicBoardCss]);

  const myToken = tokens.find((t) => t.charId === myCharId) ?? tokens[0];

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
      currentRoom?.doors.forEach((door) => {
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
        if (!gridMeta.walkableSet.has(nk)) continue;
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
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current.dragging) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY)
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
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLElement>) => {
    const step = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom((z) => Math.min(2.2, Math.max(0.75, +(z + step).toFixed(2))));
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
            onClick={() =>
              setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))
            }
            aria-label="Alejar tablero"
          >
            <ZoomOut size={15} />
          </button>
          <span className="game-zoom-label">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="game-zoom-btn"
            onClick={() =>
              setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))
            }
            aria-label="Acercar tablero"
          >
            <ZoomIn size={15} />
          </button>
          <button
            type="button"
            className="game-zoom-btn"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            aria-label="Restablecer vista"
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
            />
            <Dice3D
              value={diceValues[1]}
              rolling={turnPhase === 'ROLLING'}
              size={isDiceCentered ? 'md' : 'sm'}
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

      <section
        className="board-viewport"
        onWheel={handleWheelZoom}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <style ref={dynamicStyleRef} />

        <div className="board-canvas board-canvas--dynamic">
          <img
            className="board-reference-image"
            src="/maps/mansion-board.png"
            alt="Plano original de la Mansión Cluedo"
            draggable={false}
          />
          <div className="board-grid board-grid--dynamic">
            {Array.from({ length: board.rows }, (_, y) =>
              Array.from({ length: board.cols }, (_, x) => {
                const k = keyOf(x, y);
                const isInside = gridMeta.insideRoom.has(k);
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
                      isIntrigue ? 'board-cell--intrigue' : '',
                      isDoor ? 'board-cell--door' : '',
                      isReachable ? 'board-cell--reachable' : ''
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    aria-label={`Casilla ${x}, ${y}`}
                  >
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

          {tokens.map((tok) => {
            const char = CHARACTERS.find((c) => c.id === tok.charId);
            if (!char) return null;
            const isMine = tok.charId === myCharId;

            return (
              <div
                key={tok.charId}
                className={`board-token board-token--${tok.charId} ${isMine ? 'board-token--mine' : ''
                  }`}
                title={char.name}
              >
                <span
                  className={`board-token-piece char-bg--${char.id}`}
                  aria-label={char.name}
                />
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
              {board.rooms.map((r) => {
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