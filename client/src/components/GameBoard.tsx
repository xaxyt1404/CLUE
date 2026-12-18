import { useMemo, useRef, useState, useEffect, useCallback } from 'react';
import { CHARACTERS } from '../types/game';
import type { BoardDoor, BoardLayout } from '../data/boards';
import { RoomFurniture } from './RoomFurniture';
import '../styles/GameBoard.css';

const BOARD_DYNAMIC_STYLE_ID = 'game-board-dynamic-style';

export interface BoardTokenState {
  charId: string;
  x: number;
  y: number;
  inRoomId: string | null;
}

export interface GameBoardProps {
  board: BoardLayout;
  tokens: BoardTokenState[];
  myCharId: string;
  reachableTiles: Set<string>;
  currentRoomId?: string | null;
  zoom: number;
  onZoomChange: (nextZoom: number) => void;
  onCellClick: (x: number, y: number) => void;
  onEnterRoom: (roomId: string) => void;
  formatRoomName: (room: {
    id: string;
    name: string;
    theme?: string;
  }) => string;
  minZoom?: number;
  maxZoom?: number;
  wheelStep?: number;
}

interface BoxGeometry {
  x: number;
  y: number;
  w: number;
  h: number;
  rects?: { x: number; y: number; w: number; h: number }[];
  polygon?: [number, number][];
}

function keyOf(x: number, y: number): string {
  return `${x},${y}`;
}

function getBoxRects(box: BoxGeometry): { x: number; y: number; w: number; h: number }[] {
  return box.rects && box.rects.length > 0
    ? box.rects
    : [{ x: box.x, y: box.y, w: box.w, h: box.h }];
}

function getBoxPolygon(box: BoxGeometry): [number, number][] {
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

export function GameBoard({
  board,
  tokens,
  myCharId,
  reachableTiles,
  currentRoomId = null,
  zoom,
  onZoomChange,
  onCellClick,
  onEnterRoom,
  formatRoomName,
  minZoom = 0.35,
  maxZoom = 2.4,
  wheelStep = 0.14
}: GameBoardProps) {
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    dragging: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0
  });

  useEffect(() => {
    return () => {
      const styleEl = document.getElementById(BOARD_DYNAMIC_STYLE_ID);
      if (styleEl) styleEl.remove();
    };
  }, []);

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

  const dynamicBoardClass = useMemo(
    () =>
      `board-canvas--dynamic board-cols--${board.cols} board-rows--${board.rows} board-zoom--${Math.round(zoom * 100)}`,
    [board.cols, board.rows, zoom]
  );

  const dynamicCssText = useMemo(() => {
    const poolPoly = getBoxPolygon(board.pool);
    const rules: string[] = [
      `.board-canvas--dynamic { aspect-ratio: ${board.cols} / ${board.rows}; transform: translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom}); }`,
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
  }, [board, pan.x, pan.y, zoom, tokens, tokenGrouping]);

  useEffect(() => {
    let styleEl = document.getElementById(
      BOARD_DYNAMIC_STYLE_ID
    ) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = BOARD_DYNAMIC_STYLE_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = dynamicCssText;
  }, [dynamicCssText]);

  const currentRoomObj = useMemo(
    () =>
      currentRoomId
        ? (board.rooms ?? []).find((r) => r.id === currentRoomId) ?? null
        : null,
    [board.rooms, currentRoomId]
  );

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const btn = (e.target as HTMLElement).closest('button');
    if (btn && !btn.disabled) return;
    if ((e.target as HTMLElement).closest('.board-room-box--reachable')) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragRef.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y
    };
  }, [pan.x, pan.y]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (!dragRef.current.dragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy
    });
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLElement>) => {
    if (
      dragRef.current.dragging &&
      e.currentTarget.hasPointerCapture(e.pointerId)
    ) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current.dragging = false;
    setIsDragging(false);
  }, []);

  const handleWheelZoom = useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      const delta = e.deltaY < 0 ? wheelStep : -wheelStep;
      const next = Math.min(maxZoom, Math.max(minZoom, +(zoom + delta).toFixed(2)));
      onZoomChange(next);
    },
    [zoom, wheelStep, minZoom, maxZoom, onZoomChange]
  );

  const poolReachable = reachableTiles.has(`room:${board.pool.id}`);

  return (
    <section
      className={`board-viewport ${isDragging ? 'board-viewport--dragging' : ''}`}
      onWheel={handleWheelZoom}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className={`board-canvas ${dynamicBoardClass}`}>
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
                  onClick={() => onCellClick(x, y)}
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
                    <span className={`board-start-dot char-bg--${startCharId}`} />
                  )}
                </button>
              );
            })
          )}
        </div>

        {(board.rooms ?? []).map((room) => {
          const targetRoom = room.secretPassageTo
            ? (board.rooms ?? []).find((r) => r.id === room.secretPassageTo)
            : null;
          const isRoomReachable = reachableTiles.has(`room:${room.id}`);
          const isPassageDest =
            currentRoomObj?.secretPassageTo === room.id && isRoomReachable;

          return (
            <div
              key={room.id}
              onClick={() => isRoomReachable && onEnterRoom(room.id)}
              className={`board-room-box board-room--${room.id} ${isRoomReachable ? 'board-room-box--reachable' : ''
                }`}
            >
              <RoomFurniture theme={room.theme} />

              <div className="board-room-content">
                <div className="board-room-plaque">
                  <span className="board-room-name">{formatRoomName(room)}</span>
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

        <div
          onClick={() => poolReachable && onEnterRoom(board.pool.id)}
          className={`board-room-box board-room-box--pool board-pool--dynamic ${poolReachable ? 'board-room-box--reachable' : ''
            }`}
        >
          <RoomFurniture theme="pool" />
          <div className="board-room-content">
            <span className="board-pool-logo">CLUEDO</span>
            {poolReachable && (
              <span className="board-room-enter-badge">Entrar a Acusar</span>
            )}
          </div>
        </div>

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
  );
}