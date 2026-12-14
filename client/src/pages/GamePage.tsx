import { useState, useMemo, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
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
  HelpCircle
} from 'lucide-react';
import { CHARACTERS, MAP_OPTIONS } from '../types/game';
import { getBoardByMapId } from '../data/boards';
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

function keyOf(x: number, y: number): string {
  return `${x},${y}`;
}

export function GamePage() {
  const { roomCode = 'SALA' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { identity } = usePlayerIdentity();

  const navState = (location.state as GameLocationState | null) ?? {};
  const mapId = navState.mapId ?? 'mansion';
  const board = useMemo(() => getBoardByMapId(mapId), [mapId]);
  const mapMeta = MAP_OPTIONS.find((m) => m.id === mapId) ?? MAP_OPTIONS[0];

  const myCharId = navState.myCharacterId ?? 'scarlett';
  const myChar = CHARACTERS.find((c) => c.id === myCharId) ?? CHARACTERS[0];

  // 8 fichas siempre presentes en el tablero
  const [tokens, setTokens] = useState<TokenState[]>(() =>
    board.startPositions.map((sp) => ({
      charId: sp.charId,
      x: sp.x,
      y: sp.y,
      inRoomId: null
    }))
  );

  // Estado de turno y dados
  const [turnPhase, setTurnPhase] = useState<
    'READY_TO_ROLL' | 'ROLLING' | 'MOVING' | 'TURN_DONE'
  >('READY_TO_ROLL');
  const [diceValues, setDiceValues] = useState<[number | null, number | null]>([
    null,
    null
  ]);
  const [stepsRemaining, setStepsRemaining] = useState<number>(0);
  const [timeCardsCount] = useState<number>(0);

  // Zoom & Pan del tablero
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  // Paneles desplegables del HUD
  const [activeDrawer, setActiveDrawer] = useState<
    'none' | 'notes' | 'rumors' | 'intrigue' | 'chat'
  >('none');

  // Bloc de notas 100% manual (estados: '' | 'X' | '?' | '!')
  const [notesState, setNotesState] = useState<Record<string, string>>({});

  // Chat y bitácora de eventos públicos
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      sender: 'Mesa',
      text: `Partida iniciada en ${board.name}. Toca los dados para comenzar tu turno.`,
      system: true
    }
  ]);
  const [chatInput, setChatInput] = useState('');

  // Precalcular mapas rápidos de celdas del tablero
  const gridMeta = useMemo(() => {
    const insideRoom = new Set<string>();
    const blockedSet = new Set<string>();
    const intrigueSet = new Set<string>();
    const doorToRoom = new Map<string, string>();
    const startMap = new Map<string, string>();

    board.rooms.forEach((room) => {
      for (let rx = room.x; rx < room.x + room.w; rx++) {
        for (let ry = room.y; ry < room.y + room.h; ry++) {
          insideRoom.add(keyOf(rx, ry));
        }
      }
      room.doors.forEach((d) => {
        doorToRoom.set(keyOf(d.x, d.y), room.id);
      });
    });

    for (let px = board.pool.x; px < board.pool.x + board.pool.w; px++) {
      for (let py = board.pool.y; py < board.pool.y + board.pool.h; py++) {
        insideRoom.add(keyOf(px, py));
      }
    }
    board.pool.doors.forEach((d) => {
      doorToRoom.set(keyOf(d.x, d.y), board.pool.id);
    });

    board.blockedTiles.forEach((b) => blockedSet.add(keyOf(b.x, b.y)));
    board.intrigueTiles.forEach((t) => intrigueSet.add(keyOf(t.x, t.y)));
    board.startPositions.forEach((s) => startMap.set(keyOf(s.x, s.y), s.charId));

    return { insideRoom, blockedSet, intrigueSet, doorToRoom, startMap };
  }, [board]);

  const myToken = tokens.find((t) => t.charId === myCharId) ?? tokens[0];

  // Cálculo de casillas alcanzables por BFS respetando reglas del GDD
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

      const gotIntrigue = d1 === 1;
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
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
            id: crypto.randomUUID(),
            sender: 'Mesa',
            text: `¡${myChar.name} entró a la Piscina! Debe formular su acusación final.`,
            system: true
          }
        ]);
        return;
      }

      const room = board.rooms.find((r) => r.id === targetRoomId);
      if (room) {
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
            id: crypto.randomUUID(),
            sender: 'Mesa',
            text:
              occupants.length > 0
                ? `${myChar.name} entró a ${room.name} (habitación ocupada: no inicia rumor).`
                : `${myChar.name} entró a ${room.name} y puede iniciar un rumor.`,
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
          id: crypto.randomUUID(),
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
        id: crypto.randomUUID(),
        sender: 'Mesa',
        text: `${myChar.name} usó el pasadizo secreto hacia ${destRoom.name}.`,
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
        id: crypto.randomUUID(),
        sender: identity?.name ?? myChar.name,
        text: clean
      }
    ]);
    setChatInput('');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.dragging) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY)
    });
  };

  const handlePointerUp = () => {
    dragRef.current.dragging = false;
  };

  const currentRoomObj = myToken?.inRoomId
    ? board.rooms.find((r) => r.id === myToken.inRoomId)
    : null;

  const isDiceCentered =
    turnPhase === 'READY_TO_ROLL' || turnPhase === 'ROLLING';

  return (
    <main className="game-page">
      {/* Barra superior compacta de sala y estado */}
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
            {turnPhase === 'READY_TO_ROLL' &&
              `Tu turno (${myChar.name}) • Toca los dados`}
            {turnPhase === 'ROLLING' && 'Lanzando dados...'}
            {turnPhase === 'MOVING' && (
              <>
                <Footprints size={14} /> {stepsRemaining} pasos disponibles
              </>
            )}
            {turnPhase === 'TURN_DONE' && 'Movimiento finalizado'}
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
            onClick={() => setZoom((z) => Math.max(0.75, +(z - 0.15).toFixed(2)))}
            aria-label="Alejar tablero"
          >
            <ZoomOut size={15} />
          </button>
          <span className="game-zoom-label">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="game-zoom-btn"
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.15).toFixed(2)))}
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

      {/* HUD ESQUINA SUPERIOR IZQUIERDA: Mazo de Tiempo */}
      <aside className="hud-time-deck" aria-label="Mazo de Tiempo">
        <div className="hud-time-card">
          <Clock size={18} className="hud-time-icon" />
          <span className="hud-time-label">TIEMPO</span>
          <strong className="hud-time-count">{timeCardsCount}/8</strong>
        </div>
      </aside>

      {/* HUD ESQUINA SUPERIOR DERECHA / CENTRO: Dados de Turno */}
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

      {/* HUD DERECHA DEBAJO DE DADOS: Baraja de Intriga Colapsada */}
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

      {/* ÁREA CENTRAL: Tablero Interactivo */}
      <section
        className="board-viewport"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className="board-canvas"
          style={{
            aspectRatio: `${board.cols} / ${board.rows}`,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
          }}
        >
          {/* 1. Cuadrícula base de pasillos */}
          <div
            className="board-grid"
            style={{
              gridTemplateColumns: `repeat(${board.cols}, 1fr)`,
              gridTemplateRows: `repeat(${board.rows}, 1fr)`
            }}
          >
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
                      <HelpCircle className="board-cell-icon" />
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

          {/* 2. Habitaciones arquitectónicas con mobiliario cenital */}
          {board.rooms.map((room) => {
            const targetRoom = room.secretPassageTo
              ? board.rooms.find((r) => r.id === room.secretPassageTo)
              : null;

            return (
              <div
                key={room.id}
                className="board-room-box"
                style={{
                  left: `${(room.x / board.cols) * 100}%`,
                  top: `${(room.y / board.rows) * 100}%`,
                  width: `${(room.w / board.cols) * 100}%`,
                  height: `${(room.h / board.rows) * 100}%`
                }}
              >
                <RoomFurniture theme={room.theme} />

                {/* Aberturas reales de puertas en el muro de la habitación */}
                {room.doors.map((door, idx) => {
                  const relX = door.x - room.x;
                  const relY = door.y - room.y;
                  const style: React.CSSProperties = {};
                  if (door.side === 'top') {
                    style.top = '-3px';
                    style.left = `${(relX / room.w) * 100}%`;
                    style.width = `${(1 / room.w) * 100}%`;
                    style.height = '6px';
                  } else if (door.side === 'bottom') {
                    style.bottom = '-3px';
                    style.left = `${(relX / room.w) * 100}%`;
                    style.width = `${(1 / room.w) * 100}%`;
                    style.height = '6px';
                  } else if (door.side === 'left') {
                    style.left = '-3px';
                    style.top = `${(relY / room.h) * 100}%`;
                    style.height = `${(1 / room.h) * 100}%`;
                    style.width = '6px';
                  } else if (door.side === 'right') {
                    style.right = '-3px';
                    style.top = `${(relY / room.h) * 100}%`;
                    style.height = `${(1 / room.h) * 100}%`;
                    style.width = '6px';
                  }

                  return (
                    <span
                      key={idx}
                      className="board-room-door-gap"
                      style={style}
                    />
                  );
                })}

                <div className="board-room-content">
                  <div className="board-room-plaque">
                    <span className="board-room-name">{room.name}</span>
                  </div>
                  {targetRoom && (
                    <span className="board-room-passage">
                      ⇄ {targetRoom.name}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* 3. Piscina Central */}
          <div
            className="board-room-box board-room-box--pool"
            style={{
              left: `${(board.pool.x / board.cols) * 100}%`,
              top: `${(board.pool.y / board.rows) * 100}%`,
              width: `${(board.pool.w / board.cols) * 100}%`,
              height: `${(board.pool.h / board.rows) * 100}%`
            }}
          >
            <RoomFurniture theme="pool" />
            {board.pool.doors.map((door, idx) => {
              const relX = door.x - board.pool.x;
              const relY = door.y - board.pool.y;
              const style: React.CSSProperties = {};
              if (door.side === 'top') {
                style.top = '-3px';
                style.left = `${(relX / board.pool.w) * 100}%`;
                style.width = `${(1 / board.pool.w) * 100}%`;
                style.height = '6px';
              } else if (door.side === 'bottom') {
                style.bottom = '-3px';
                style.left = `${(relX / board.pool.w) * 100}%`;
                style.width = `${(1 / board.pool.w) * 100}%`;
                style.height = '6px';
              } else if (door.side === 'left') {
                style.left = '-3px';
                style.top = `${(relY / board.pool.h) * 100}%`;
                style.height = `${(1 / board.pool.h) * 100}%`;
                style.width = '6px';
              } else if (door.side === 'right') {
                style.right = '-3px';
                style.top = `${(relY / board.pool.h) * 100}%`;
                style.height = `${(1 / board.pool.h) * 100}%`;
                style.width = '6px';
              }
              return (
                <span key={idx} className="board-room-door-gap" style={style} />
              );
            })}
            <div className="board-room-content">
              <span className="board-pool-logo">CLUEDO</span>
            </div>
          </div>

          {/* 4. Las 8 Fichas de Sospechosos */}
          {tokens.map((tok) => {
            const char = CHARACTERS.find((c) => c.id === tok.charId);
            if (!char) return null;
            const isMine = tok.charId === myCharId;

            return (
              <div
                key={tok.charId}
                className={`board-token ${isMine ? 'board-token--mine' : ''}`}
                style={{
                  left: `${(tok.x / board.cols) * 100}%`,
                  top: `${(tok.y / board.rows) * 100}%`,
                  width: `${(1 / board.cols) * 100}%`,
                  height: `${(1 / board.rows) * 100}%`
                }}
                title={char.name}
              >
                <span className={`board-token-piece char-bg--${char.id}`}>
                  {char.name.slice(0, 2).toUpperCase()}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* BARRA INFERIOR HUD: Bloc (Izq) • Baraja de Rumores (Centro) • Chat (Der) */}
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

      {/* PANEL DESPLEGABLE: BLOC DE NOTAS 100% MANUAL */}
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
                    <span>{r.name}</span>
                    <span className="notes-mark">{notesState[k] ?? ''}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PANEL DESPLEGABLE: BARAJA DE RUMORES (PISTAS EN MANO) */}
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

      {/* PANEL DESPLEGABLE: BARAJA DE INTRIGA */}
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

      {/* PANEL DESPLEGABLE: CHAT DE SALA */}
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