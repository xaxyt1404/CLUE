import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  CHARACTERS,
  WEAPONS,
  INTRIGUE_ACTION_TEMPLATES,
  type IntrigueCard as IntrigueCardData
} from '../types/game';
import { type BoardLayout, type BoardRoom } from '../data/boards';
import { type InquiryMode } from '../components/RumorInquiryModal';
import { type RumorCardData } from '../types/rumorCards';

export type TurnPhase =
  | 'READY_TO_ROLL'
  | 'ROLLING'
  | 'SHOWING_RESULT'
  | 'MOVING'
  | 'TURN_DONE';

export interface TokenState {
  charId: string;
  x: number;
  y: number;
  inRoomId: string | null;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  system?: boolean;
}

export interface UseGameEngineParams {
  board: BoardLayout;
  rumorDeck: RumorCardData[];
  myCharId: string;
  playerLabel: string;
  onBeforeRoll?: () => void;
  onAppendMessage: (msg: ChatMessage) => void;
}

const AUTO_END_TURN_SECONDS = 6;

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

function shuffleDeck<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    let j = 0;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const rand = new Uint32Array(1);
      crypto.getRandomValues(rand);
      j = rand[0] % (i + 1);
    } else {
      j = Math.floor(Math.random() * (i + 1));
    }
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function keyOf(x: number, y: number): string {
  return `${x},${y}`;
}

export function formatRoomName(room: {
  id: string;
  name: string;
  theme?: string;
}): string {
  if (
    room.theme === 'guest' ||
    room.id === 'guest-house' ||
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

function getRoomCenter(box: {
  x: number;
  y: number;
  w: number;
  h: number;
}): { x: number; y: number } {
  return {
    x: box.x + Math.floor(box.w / 2),
    y: box.y + Math.floor(box.h / 2)
  };
}

export function useGameEngine({
  board,
  rumorDeck,
  myCharId,
  playerLabel,
  onBeforeRoll,
  onAppendMessage
}: UseGameEngineParams) {
  const myChar = useMemo(
    () => CHARACTERS.find((c) => c.id === myCharId) ?? CHARACTERS[0],
    [myCharId]
  );

  const roomById = useMemo(() => {
    const map = new Map<string, BoardRoom>();
    (board.rooms ?? []).forEach((r) => map.set(r.id, r));
    return map;
  }, [board.rooms]);

  const [tokens, setTokens] = useState<TokenState[]>(() =>
    (board.startPositions ?? []).map((sp) => ({
      charId: sp.charId,
      x: sp.x,
      y: sp.y,
      inRoomId: null
    }))
  );

  const [turnPhase, setTurnPhase] = useState<TurnPhase>('READY_TO_ROLL');
  const [rollCount, setRollCount] = useState<number>(0);
  const [diceValues, setDiceValues] = useState<[number | null, number | null]>([
    null,
    null
  ]);
  const [stepsRemaining, setStepsRemaining] = useState<number>(0);
  const [stoppedOnIntrigueTile, setStoppedOnIntrigueTile] = useState(false);
  const [hasRumoredThisTurn, setHasRumoredThisTurn] = useState(false);
  const [autoEndCountdown, setAutoEndCountdown] = useState<number | null>(null);

  const [inquiryModalState, setInquiryModalState] = useState<{
    mode: InquiryMode;
    roomId: string;
  } | null>(null);

  const [rumorResponseState, setRumorResponseState] = useState<{
    active: boolean;
    resultText: string | null;
  } | null>(null);

  const [matchOutcome, setMatchOutcome] = useState<'WON' | 'ELIMINATED' | null>(
    null
  );

  const [intrigueFanOpen, setIntrigueFanOpen] = useState(false);
  const [revealedDrawnCard, setRevealedDrawnCard] =
    useState<IntrigueCardData | null>(null);

  useEffect(() => {
    setTokens(
      (board.startPositions ?? []).map((sp) => ({
        charId: sp.charId,
        x: sp.x,
        y: sp.y,
        inRoomId: null
      }))
    );
    setTurnPhase('READY_TO_ROLL');
    setDiceValues([null, null]);
    setStepsRemaining(0);
    setStoppedOnIntrigueTile(false);
    setHasRumoredThisTurn(false);
    setAutoEndCountdown(null);
    setInquiryModalState(null);
    setRumorResponseState(null);
    setMatchOutcome(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board.id]);

  const [confidentialEnvelope] = useState(() => {
    const rooms = board.rooms ?? [];
    const suspect = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id;
    const weapon = WEAPONS[Math.floor(Math.random() * WEAPONS.length)];
    const room =
      rooms.length > 0
        ? rooms[Math.floor(Math.random() * rooms.length)].id
        : 'pool';
    return { suspect, weapon, room };
  });

  const [intrigueDeck, setIntrigueDeck] = useState<IntrigueCardData[]>(() => {
    const timeCards: IntrigueCardData[] = Array.from({ length: 8 }, (_, i) => ({
      id: `time-${i + 1}`,
      type: 'TIME',
      title: 'Carta de Tiempo',
      timing: 'Automática al robarse',
      description: 'Avanza el reloj global. Quien robe la 8.ª carta queda eliminado.'
    }));

    const actionCards: IntrigueCardData[] = [];
    INTRIGUE_ACTION_TEMPLATES.forEach((tpl, idx) => {
      const copies = tpl.title === 'Toma otro turno' ? 4 : 2;
      for (let c = 0; c < copies; c++) {
        actionCards.push({ ...tpl, id: `act-${idx}-${c}` });
      }
    });

    return shuffleDeck([...timeCards, ...actionCards]);
  });

  const [timeRevealed, setTimeRevealed] = useState<number>(0);
  const [myIntrigueHand, setMyIntrigueHand] = useState<IntrigueCardData[]>([]);
  const [isEliminated, setIsEliminated] = useState(false);

  const myToken = useMemo(
    () => tokens.find((t) => t.charId === myCharId) ?? tokens[0],
    [tokens, myCharId]
  );

  const currentRoomObj = myToken?.inRoomId
    ? roomById.get(myToken.inRoomId) ?? null
    : null;

  const isInPool = myToken?.inRoomId === board.pool.id;

  const isCurrentRoomEmpty =
    Boolean(currentRoomObj) &&
    tokens.filter(
      (t) => t.inRoomId === currentRoomObj!.id && t.charId !== myCharId
    ).length === 0;

  const isInOccupiedRoom =
    turnPhase === 'MOVING' && Boolean(currentRoomObj) && !isCurrentRoomEmpty;

  const canShowRumorBtn =
    !isEliminated &&
    !isInPool &&
    !hasRumoredThisTurn &&
    Boolean(currentRoomObj) &&
    isCurrentRoomEmpty &&
    (turnPhase === 'MOVING' || turnPhase === 'TURN_DONE');

  const canShowPassageBtn =
    !isEliminated &&
    turnPhase === 'MOVING' &&
    stepsRemaining >= 1 &&
    Boolean(currentRoomObj?.secretPassageTo);

  const shouldAutoEndTurn =
    !isEliminated &&
    turnPhase === 'TURN_DONE' &&
    !inquiryModalState &&
    !rumorResponseState?.active &&
    !intrigueFanOpen &&
    !matchOutcome &&
    (rumorResponseState?.resultText != null
      ? true
      : !currentRoomObj || !isCurrentRoomEmpty || stoppedOnIntrigueTile);

  const canShowEndTurnBtn =
    !isEliminated &&
    !inquiryModalState &&
    !rumorResponseState?.active &&
    (turnPhase === 'TURN_DONE' || isInOccupiedRoom);

  const handleEndTurn = useCallback(() => {
    setAutoEndCountdown(null);
    setRumorResponseState(null);
    setStoppedOnIntrigueTile(false);
    setHasRumoredThisTurn(false);
    setDiceValues([null, null]);
    setStepsRemaining(0);
    setTurnPhase('READY_TO_ROLL');
  }, []);

  useEffect(() => {
    if (!shouldAutoEndTurn) {
      setAutoEndCountdown(null);
      return;
    }

    setAutoEndCountdown((curr) => (curr === null ? AUTO_END_TURN_SECONDS : curr));

    const intervalId = window.setInterval(() => {
      setAutoEndCountdown((curr) => {
        if (curr === null) return null;
        if (curr <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return curr - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [shouldAutoEndTurn]);

  useEffect(() => {
    if (autoEndCountdown === 0 && shouldAutoEndTurn) {
      handleEndTurn();
    }
  }, [autoEndCountdown, shouldAutoEndTurn, handleEndTurn]);

  const triggerIntrigueDraw = useCallback(() => {
    if (intrigueDeck.length === 0 || isEliminated) return;
    setAutoEndCountdown(null);
    setRevealedDrawnCard(null);
    setIntrigueFanOpen(true);
  }, [intrigueDeck.length, isEliminated]);

  const handlePickFanCard = useCallback(
    (pickIndex = 0): IntrigueCardData | null => {
      if (intrigueDeck.length === 0) return null;
      const safeIndex = Math.max(0, Math.min(pickIndex, intrigueDeck.length - 1));
      const drawn = intrigueDeck[safeIndex];
      const rest = intrigueDeck.filter((_, idx) => idx !== safeIndex);

      setIntrigueDeck(rest);
      setRevealedDrawnCard(drawn);
      return drawn;
    },
    [intrigueDeck]
  );

  const commitDrawnCard = useCallback(
    (drawn: IntrigueCardData) => {
      if (drawn.type === 'TIME') {
        const nextTime = timeRevealed + 1;
        setTimeRevealed(nextTime);
        onAppendMessage({
          id: createId(),
          sender: 'Mesa',
          text: `⏳ ¡Carta de Tiempo revelada (${nextTime}/8)!`,
          system: true
        });
        if (nextTime >= 8) {
          setIsEliminated(true);
          setMyIntrigueHand([]);
          setMatchOutcome('ELIMINATED');
        }
      } else {
        setMyIntrigueHand((prev) => [...prev, drawn]);
      }
      setRevealedDrawnCard(null);
    },
    [timeRevealed, onAppendMessage]
  );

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
      (room.doors ?? []).forEach((d) => registerDoor(d.x, d.y, room.id));
    });

    getBoxRects(board.pool).forEach((rect) => {
      for (let px = rect.x; px < rect.x + rect.w; px++) {
        for (let py = rect.y; py < rect.y + rect.h; py++) {
          insideRoom.add(keyOf(px, py));
        }
      }
    });
    (board.pool.doors ?? []).forEach((d) => registerDoor(d.x, d.y, board.pool.id));

    (board.blockedTiles ?? []).forEach((b) => blockedSet.add(keyOf(b.x, b.y)));
    (board.intrigueTiles ?? []).forEach((t) => intrigueSet.add(keyOf(t.x, t.y)));
    (board.startPositions ?? []).forEach((s) =>
      startMap.set(keyOf(s.x, s.y), s.charId)
    );

    return { insideRoom, blockedSet, intrigueSet, doorToRooms, startMap };
  }, [board]);

  const { reachableTiles, roomEnterCost } = useMemo(() => {
    const validTargets = new Set<string>();
    const costMap = new Map<string, number>();

    if (
      turnPhase !== 'MOVING' ||
      stepsRemaining <= 0 ||
      !myToken ||
      isEliminated
    ) {
      return { reachableTiles: validTargets, roomEnterCost: costMap };
    }

    const recordRoomCost = (roomId: string, cost: number) => {
      const prev = costMap.get(roomId);
      if (prev === undefined || cost < prev) {
        costMap.set(roomId, cost);
      }
    };

    const visited = new Map<string, number>();
    const queue: { x: number; y: number; dist: number; fromRoomId?: string }[] =
      [];

    if (myToken.inRoomId) {
      if (myToken.inRoomId === board.pool.id) {
        return { reachableTiles: validTargets, roomEnterCost: costMap };
      }
      const currentRoom = roomById.get(myToken.inRoomId);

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

      if (currentRoom?.secretPassageTo && stepsRemaining >= 1) {
        const destRoom = roomById.get(currentRoom.secretPassageTo);
        if (destRoom) {
          validTargets.add(`room:${destRoom.id}`);
          recordRoomCost(destRoom.id, 1);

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
            recordRoomCost(roomId, enterCost);
            return;
          }

          const roomObj = roomById.get(roomId);
          if (!roomObj) return;

          validTargets.add(`room:${roomId}`);
          recordRoomCost(roomId, enterCost);

          const doors = roomObj.doors ?? [];
          if (doors.length >= 1 && enterCost + 1 <= stepsRemaining) {
            const exitDist = enterCost + 1;
            doors.forEach((exitDoor) => {
              const exitKey = keyOf(exitDoor.x, exitDoor.y);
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

    return { reachableTiles: validTargets, roomEnterCost: costMap };
  }, [
    turnPhase,
    stepsRemaining,
    myToken,
    roomById,
    board,
    gridMeta,
    isEliminated
  ]);

  const handleRollTurnDice = useCallback(() => {
    if (turnPhase !== 'READY_TO_ROLL' || isEliminated) return;

    const d1 = rollFairDie();
    const d2 = rollFairDie();
    const total = d1 + d2;

    setAutoEndCountdown(null);
    setRumorResponseState(null);
    setStoppedOnIntrigueTile(false);
    setHasRumoredThisTurn(false);
    setDiceValues([d1, d2]);
    setRollCount((c) => c + 1);
    setTurnPhase('ROLLING');
    onBeforeRoll?.();

    window.setTimeout(() => {
      setTurnPhase('SHOWING_RESULT');

      window.setTimeout(() => {
        setStepsRemaining(total);
        setTurnPhase('MOVING');

        const gotIntrigue = d1 === 1;
        onAppendMessage({
          id: createId(),
          sender: 'Mesa',
          text: `${playerLabel} sacó ${total} pasos${gotIntrigue ? ' y símbolo ? de Intriga' : ''
            }.`,
          system: true
        });

        if (gotIntrigue) {
          triggerIntrigueDraw();
        }
      }, 550);
    }, 2000);
  }, [
    turnPhase,
    isEliminated,
    onBeforeRoll,
    onAppendMessage,
    playerLabel,
    triggerIntrigueDraw
  ]);

  const handleEnterRoom = useCallback(
    (targetRoomId: string) => {
      if (!reachableTiles.has(`room:${targetRoomId}`) || isEliminated) return;

      if (targetRoomId === board.pool.id) {
        const center = getRoomCenter(board.pool);
        setTokens((prev) =>
          prev.map((t) =>
            t.charId === myCharId
              ? { ...t, x: center.x, y: center.y, inRoomId: board.pool.id }
              : t
          )
        );
        setStepsRemaining(0);
        setStoppedOnIntrigueTile(false);
        setTurnPhase('TURN_DONE');
        onAppendMessage({
          id: createId(),
          sender: 'Mesa',
          text: `¡${myChar.name} entró a la Piscina! Puede formular su acusación final.`,
          system: true
        });
        setInquiryModalState({ mode: 'accusation', roomId: board.pool.id });
        return;
      }

      const room = roomById.get(targetRoomId);
      if (!room) return;

      const cost = roomEnterCost.get(targetRoomId) ?? stepsRemaining;
      const remaining = Math.max(0, stepsRemaining - cost);
      const roomLabel = formatRoomName(room);
      const occupantsBefore = tokens.filter(
        (t) => t.inRoomId === room.id && t.charId !== myCharId
      );
      const isOccupied = occupantsBefore.length > 0;
      const center = getRoomCenter(room);

      setTokens((prev) =>
        prev.map((t) =>
          t.charId === myCharId
            ? { ...t, x: center.x, y: center.y, inRoomId: room.id }
            : t
        )
      );
      setStoppedOnIntrigueTile(false);

      if (isOccupied) {
        setStepsRemaining(remaining);
        setTurnPhase(remaining > 0 ? 'MOVING' : 'TURN_DONE');
        onAppendMessage({
          id: createId(),
          sender: 'Mesa',
          text:
            remaining > 0
              ? `${myChar.name} entró a ${roomLabel} (ocupada, sin rumor). Quedan ${remaining} pasos para salir o terminar turno.`
              : `${myChar.name} entró a ${roomLabel} (ocupada, sin rumor).`,
          system: true
        });
        return;
      }

      setStepsRemaining(remaining);
      setTurnPhase(remaining > 0 ? 'MOVING' : 'TURN_DONE');

      onAppendMessage({
        id: createId(),
        sender: 'Mesa',
        text:
          remaining > 0
            ? `${myChar.name} entró a ${roomLabel} (-${cost} pasos). Quedan ${remaining} pasos.`
            : `${myChar.name} entró a ${roomLabel}.`,
        system: true
      });
    },
    [
      reachableTiles,
      isEliminated,
      board.pool,
      myCharId,
      myChar.name,
      roomById,
      roomEnterCost,
      stepsRemaining,
      tokens,
      onAppendMessage
    ]
  );

  const handleCellClick = useCallback(
    (x: number, y: number) => {
      const k = keyOf(x, y);
      if (!reachableTiles.has(k) || isEliminated) return;

      const isIntrigue = gridMeta.intrigueSet.has(k);
      const isDoorway = gridMeta.doorToRooms.has(k);

      setTokens((prev) =>
        prev.map((t) =>
          t.charId === myCharId ? { ...t, x, y, inRoomId: null } : t
        )
      );
      setStepsRemaining(0);
      setStoppedOnIntrigueTile(isIntrigue);
      setTurnPhase('TURN_DONE');

      if (isIntrigue) {
        onAppendMessage({
          id: createId(),
          sender: 'Mesa',
          text: `${myChar.name} se detuvo en una casilla de Intriga (?) y roba una carta.`,
          system: true
        });
        triggerIntrigueDraw();
      } else if (isDoorway) {
        onAppendMessage({
          id: createId(),
          sender: 'Mesa',
          text: `${myChar.name} quedó en la entrada de la habitación.`,
          system: true
        });
      }
    },
    [
      reachableTiles,
      isEliminated,
      gridMeta,
      myCharId,
      myChar.name,
      onAppendMessage,
      triggerIntrigueDraw
    ]
  );

  const handleUseSecretPassage = useCallback(() => {
    if (
      turnPhase !== 'MOVING' ||
      stepsRemaining < 1 ||
      !myToken?.inRoomId ||
      isEliminated
    ) {
      return;
    }
    const currentRoom = roomById.get(myToken.inRoomId);
    if (!currentRoom?.secretPassageTo) return;
    const destRoom = roomById.get(currentRoom.secretPassageTo);
    if (!destRoom) return;

    const remainingAfterPassage = stepsRemaining - 1;
    const center = getRoomCenter(destRoom);

    setTokens((prev) =>
      prev.map((t) =>
        t.charId === myCharId
          ? { ...t, x: center.x, y: center.y, inRoomId: destRoom.id }
          : t
      )
    );
    setStoppedOnIntrigueTile(false);

    if (remainingAfterPassage === 0) {
      setStepsRemaining(0);
      setTurnPhase('TURN_DONE');
      onAppendMessage({
        id: createId(),
        sender: 'Mesa',
        text: `${myChar.name} usó el pasadizo secreto hacia ${formatRoomName(destRoom)} (-1 paso).`,
        system: true
      });
    } else {
      setStepsRemaining(remainingAfterPassage);
      setTurnPhase('MOVING');
      onAppendMessage({
        id: createId(),
        sender: 'Mesa',
        text: `${myChar.name} cruzó el pasadizo hacia ${formatRoomName(destRoom)} (-1 paso). Quedan ${remainingAfterPassage} pasos.`,
        system: true
      });
    }
  }, [
    turnPhase,
    stepsRemaining,
    myToken,
    isEliminated,
    roomById,
    myCharId,
    myChar.name,
    onAppendMessage
  ]);

  const handleOpenRumorFromHud = useCallback(() => {
    if (
      !currentRoomObj ||
      !isCurrentRoomEmpty ||
      hasRumoredThisTurn ||
      isEliminated
    ) {
      return;
    }
    setAutoEndCountdown(null);
    setInquiryModalState({ mode: 'rumor', roomId: currentRoomObj.id });
  }, [currentRoomObj, isCurrentRoomEmpty, hasRumoredThisTurn, isEliminated]);

  const handleConfirmInquiry = useCallback(
    ({
      roomCard,
      suspectCard,
      weaponCard
    }: {
      roomCard: RumorCardData;
      suspectCard: RumorCardData;
      weaponCard: RumorCardData;
    }) => {
      const currentMode = inquiryModalState?.mode ?? 'rumor';
      setInquiryModalState(null);

      if (currentMode === 'accusation') {
        const isCorrect =
          suspectCard.id === confidentialEnvelope.suspect &&
          weaponCard.name === confidentialEnvelope.weapon &&
          roomCard.id === confidentialEnvelope.room;

        if (isCorrect) {
          setMatchOutcome('WON');
        } else {
          setIsEliminated(true);
          setMyIntrigueHand([]);
          setMatchOutcome('ELIMINATED');
        }
        return;
      }

      const roomObj = roomById.get(roomCard.id);
      if (roomObj) {
        const center = getRoomCenter(roomObj);
        setTokens((prev) =>
          prev.map((t) =>
            t.charId === suspectCard.id
              ? { ...t, x: center.x, y: center.y, inRoomId: roomCard.id }
              : t
          )
        );
      }

      onAppendMessage({
        id: createId(),
        sender: playerLabel,
        text: `🔍 Rumor en ${roomCard.name}: ${suspectCard.name} con ${weaponCard.name}.`
      });

      setHasRumoredThisTurn(true);
      setStepsRemaining(0);
      setTurnPhase('TURN_DONE');

      const mentionedMyCharacter = suspectCard.id === myCharId;

      if (mentionedMyCharacter && intrigueDeck.length > 0 && !isEliminated) {
        triggerIntrigueDraw();
      }

      setRumorResponseState({
        active: true,
        resultText: null
      });

      window.setTimeout(() => {
        setRumorResponseState({
          active: false,
          resultText:
            'Ningún sospechoso pudo desmentir tu rumor. Puedes terminar tu turno o esperar la cuenta de 6s.'
        });
      }, 1800);
    },
    [
      inquiryModalState?.mode,
      confidentialEnvelope,
      roomById,
      onAppendMessage,
      playerLabel,
      intrigueDeck.length,
      isEliminated,
      triggerIntrigueDraw
    ]
  );

  const dismissRumorResult = useCallback(() => {
    setRumorResponseState(null);
  }, []);

  const availableRoomsForInquiry = useMemo(
    () => rumorDeck.filter((c) => c.category === 'room'),
    [rumorDeck]
  );

  return {
    myChar,
    tokens,
    turnPhase,
    rollCount,
    diceValues,
    stepsRemaining,
    autoEndCountdown,
    intrigueDeck,
    timeRevealed,
    myIntrigueHand,
    isEliminated,
    gridMeta,
    reachableTiles,
    currentRoomObj,
    isCurrentRoomEmpty,
    hasRumoredThisTurn,
    canShowRumorBtn,
    canShowPassageBtn,
    canShowEndTurnBtn,
    inquiryModalState,
    availableRoomsForInquiry,
    rumorResponseState,
    matchOutcome,
    intrigueFanOpen,
    revealedDrawnCard,
    setInquiryModalState,
    setIntrigueFanOpen,
    setMatchOutcome,
    dismissRumorResult,
    handleRollTurnDice,
    handleEnterRoom,
    handleCellClick,
    handleUseSecretPassage,
    handleOpenRumorFromHud,
    handleConfirmInquiry,
    handleEndTurn,
    handlePickFanCard,
    commitDrawnCard
  };
}