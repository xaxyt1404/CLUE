import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  useParams,
  useLocation,
  useNavigate,
  useSearchParams
} from 'react-router-dom';
import {
  Search,
  X,
  Footprints,
  DoorOpen,
  FlagOff,
  Timer,
  MessageSquare
} from 'lucide-react';
import { getBoardByMapId } from '../data/boards';
import { usePlayerIdentity } from '../hooks/usePlayerIdentity';
import {
  useGameEngine,
  formatRoomName,
  type ChatMessage
} from '../hooks/useGameEngine';
import { CHARACTERS, type IntrigueCard as IntrigueCardData } from '../types/game';
import { GameBoard } from '../components/GameBoard';
import { Dice3D } from '../components/Dice3D';
import { IntrigueCard } from '../components/IntrigueCard';
import { IntrigueDrawOverlay } from '../components/IntrigueDrawOverlay';
import { RumorCard } from '../components/RumorCard';
import { RumorInquiryModal } from '../components/RumorInquiryModal';
import { SuspectCard } from '../components/SuspectCard';
import { CharacterBioModal } from '../components/CharacterBioModal';
import { DetectiveNotepad, type NotepadMarks } from '../components/DetectiveNotepad';
import {
  buildRumorDeck,
  getRoomsForMap,
  type RoomDefinition,
  type RumorCardData
} from '../types/rumorCards';
import { RoomChatDrawer } from '../components/RoomChatDrawer';
import '../styles/GamePage.css';

type DrawerType = 'none' | 'notes' | 'rumors' | 'intrigue' | 'chat';

const DRAWER_CLOSE_MS = 200;

interface TurnOrderEntry {
  playerId: string;
  name: string;
  characterId: string | null;
  total: number;
  isBot?: boolean;
  isHost: boolean;
}

interface GameLocationState {
  mapId?: string;
  myCharacterId?: string;
  players?: TurnOrderEntry[];
  turnOrder?: TurnOrderEntry[];
}

function createMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function GamePage() {
  const { roomCode = 'SALA' } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { identity } = usePlayerIdentity();

  const handoffState = useMemo<GameLocationState>(() => {
    const fromNav = (location.state as GameLocationState | null) ?? null;
    if (fromNav?.myCharacterId || fromNav?.turnOrder?.length) {
      return fromNav;
    }
    try {
      const raw = sessionStorage.getItem(`clue:game-handoff:${roomCode.toUpperCase()}`);
      if (!raw) return {};
      return JSON.parse(raw) as GameLocationState;
    } catch {
      return {};
    }
  }, [location.state, roomCode]);

  const mapId = searchParams.get('map') ?? handoffState.mapId ?? 'mansion';
  const board = useMemo(() => getBoardByMapId(mapId), [mapId]);
  const myCharId = handoffState.myCharacterId ?? 'scarlett';
  const turnOrder = useMemo<TurnOrderEntry[]>(
    () => handoffState.turnOrder ?? handoffState.players ?? [],
    [handoffState.turnOrder, handoffState.players]
  );

  /* Fuente única de habitaciones del mapa activo (sin fallback a otro mapa) */
  const activeRooms = useMemo<readonly RoomDefinition[]>(() => {
    const catalogRooms = getRoomsForMap(mapId);
    if (catalogRooms.length > 0) {
      return catalogRooms.map((room) => ({
        id: room.id,
        name: room.name
      }));
    }
    return (board.rooms ?? []).map((room) => ({
      id: room.id,
      name: formatRoomName(room)
    }));
  }, [board.rooms, mapId]);

  const rumorDeck = useMemo(
    () => buildRumorDeck(mapId, activeRooms),
    [mapId, activeRooms]
  );

  const myRumorCards = useMemo<RumorCardData[]>(() => {
    const suspect =
      rumorDeck.find((c) => c.category === 'suspect' && c.id === 'mustard') ??
      rumorDeck.find((c) => c.category === 'suspect');
    const weapon = rumorDeck.find((c) => c.category === 'weapon');
    const room = rumorDeck.find((c) => c.category === 'room');
    return [suspect, weapon, room].filter((c): c is RumorCardData => Boolean(c));
  }, [rumorDeck]);

  const [zoom, setZoom] = useState<number>(1);
  const [zoomOpen, setZoomOpen] = useState<boolean>(false);
  const [suspectModalOpen, setSuspectModalOpen] = useState<boolean>(false);
  const [suspectCardFlipped, setSuspectCardFlipped] = useState<boolean>(false);
  const [bioModalOpen, setBioModalOpen] = useState<boolean>(false);
  const zoomPopoverRef = useRef<HTMLDivElement | null>(null);

  const [activeDrawer, setActiveDrawer] = useState<DrawerType>('none');
  const [closingDrawer, setClosingDrawer] = useState<DrawerType>('none');
  const drawerTimerRef = useRef<number | null>(null);

  /* Estado en memoria aislado por partida y mapa; se limpia al desmontar o cambiar de sesión */
  const matchSessionKey = `${roomCode.toUpperCase()}:${mapId}`;
  const [notesBySession, setNotesBySession] = useState<Record<string, NotepadMarks>>({});
  const notesState = notesBySession[matchSessionKey] ?? {};

  const handleNotesChange = useCallback(
    (nextMarks: NotepadMarks) => {
      setNotesBySession({
        [matchSessionKey]: nextMarks
      });
    },
    [matchSessionKey]
  );

  useEffect(() => {
    return () => {
      setNotesBySession({});
    };
  }, [matchSessionKey]);

  const timeDeckRef = useRef<HTMLElement | null>(null);
  const intrigueDeckRef = useRef<HTMLDivElement | null>(null);
  const [plusOneTarget, setPlusOneTarget] = useState<'TIME' | 'ACTION' | null>(null);
  const plusOneTimerRef = useRef<number | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const orderSummary =
      turnOrder.length > 0
        ? ` Orden: ${turnOrder.map((p, i) => `${i + 1}. ${p.name}`).join(' → ')}.`
        : '';
    return [
      {
        id: 'm1',
        sender: 'Mesa',
        text: `Partida iniciada en ${board.name}.${orderSummary} Toca los dados para comenzar tu turno.`,
        system: true
      }
    ];
  });
  const [chatInput, setChatInput] = useState('');

  const appendMessage = useCallback((msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  }, []);

  const clearDrawerTimer = useCallback(() => {
    if (drawerTimerRef.current !== null) {
      window.clearTimeout(drawerTimerRef.current);
      drawerTimerRef.current = null;
    }
  }, []);

  const closeDrawerImmediate = useCallback(() => {
    clearDrawerTimer();
    setClosingDrawer('none');
    setActiveDrawer('none');
  }, [clearDrawerTimer]);

  const closeDrawerAnimated = useCallback(() => {
    clearDrawerTimer();
    if (activeDrawer === 'none') {
      setClosingDrawer('none');
      return;
    }
    const drawerToClose = activeDrawer;
    setClosingDrawer(drawerToClose);
    drawerTimerRef.current = window.setTimeout(() => {
      setActiveDrawer((curr) => (curr === drawerToClose ? 'none' : curr));
      setClosingDrawer((curr) => (curr === drawerToClose ? 'none' : curr));
      drawerTimerRef.current = null;
    }, DRAWER_CLOSE_MS);
  }, [activeDrawer, clearDrawerTimer]);

  const handleDrawerToggle = useCallback(
    (target: Exclude<DrawerType, 'none'>) => {
      clearDrawerTimer();
      if (activeDrawer === target) {
        setClosingDrawer(target);
        drawerTimerRef.current = window.setTimeout(() => {
          setActiveDrawer((curr) => (curr === target ? 'none' : curr));
          setClosingDrawer((curr) => (curr === target ? 'none' : curr));
          drawerTimerRef.current = null;
        }, DRAWER_CLOSE_MS);
        return;
      }
      setClosingDrawer('none');
      setActiveDrawer(target);
    },
    [activeDrawer, clearDrawerTimer]
  );

  useEffect(() => {
    return () => {
      clearDrawerTimer();
      if (plusOneTimerRef.current !== null) {
        window.clearTimeout(plusOneTimerRef.current);
      }
    };
  }, [clearDrawerTimer]);

  useEffect(() => {
    if (!zoomOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (
        zoomPopoverRef.current &&
        !zoomPopoverRef.current.contains(e.target as Node)
      ) {
        setZoomOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [zoomOpen]);

  const engine = useGameEngine({
    board,
    rumorDeck,
    myCharId,
    playerLabel: identity?.name ?? 'Jugador',
    onBeforeRoll: () => {
      closeDrawerImmediate();
      setZoomOpen(false);
    },
    onAppendMessage: appendMessage
  });

  const myCharacterInfo = useMemo(
    () => CHARACTERS.find((c) => c.id === engine.myChar.id) ?? CHARACTERS[0],
    [engine.myChar.id]
  );

  const chatAuthorLabel = useMemo(() => {
    const playerName = identity?.name?.trim();
    if (playerName && playerName.toLowerCase() !== engine.myChar.name.toLowerCase()) {
      return `${engine.myChar.name} (${playerName})`;
    }
    return engine.myChar.name;
  }, [identity?.name, engine.myChar.name]);

  const handleLandDrawnCard = useCallback(
    (card: IntrigueCardData) => {
      engine.commitDrawnCard(card);
      setPlusOneTarget(card.type === 'TIME' ? 'TIME' : 'ACTION');
      if (plusOneTimerRef.current !== null) {
        window.clearTimeout(plusOneTimerRef.current);
      }
      plusOneTimerRef.current = window.setTimeout(() => {
        setPlusOneTarget(null);
        plusOneTimerRef.current = null;
      }, 950);
    },
    [engine]
  );

  const myToken = useMemo(
    () => engine.tokens.find((t) => t.charId === myCharId) ?? engine.tokens[0],
    [engine.tokens, myCharId]
  );

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatInput.trim();
    if (!clean) return;
    appendMessage({
      id: createMessageId(),
      sender: chatAuthorLabel,
      text: clean
    });
    setChatInput('');
  };

  const isDiceCentered =
    engine.turnPhase === 'READY_TO_ROLL' ||
    engine.turnPhase === 'ROLLING' ||
    engine.turnPhase === 'SHOWING_RESULT';

  const hasActionHud =
    engine.canShowRumorBtn ||
    engine.canShowPassageBtn ||
    engine.canShowEndTurnBtn;

  void navigate;
  void roomCode;

  return (
    <main className="game-page" translate="no">
      <header className="game-topbar">
        <button
          type="button"
          className="game-char-btn"
          onClick={() => setSuspectModalOpen(true)}
          title="Ver tarjeta y poder de tu sospechoso"
          aria-label={`Ver tarjeta de ${engine.myChar.name}`}
        >
          <span className={`game-char-dot char-bg--${engine.myChar.id}`} />
          <span className="game-char-name">{engine.myChar.name}</span>
        </button>

        <div className="game-status-pill">
          <span className="game-status-text">
            {engine.isEliminated && <span>Eliminado • Respondiendo rumores</span>}
            {!engine.isEliminated && engine.turnPhase === 'READY_TO_ROLL' && (
              <span>Tu turno • Toca los dados</span>
            )}
            {!engine.isEliminated && engine.turnPhase === 'ROLLING' && (
              <span>Lanzando dados...</span>
            )}
            {!engine.isEliminated && engine.turnPhase === 'SHOWING_RESULT' && (
              <span>
                Resultado:{' '}
                {(engine.diceValues[0] ?? 0) + (engine.diceValues[1] ?? 0)}
              </span>
            )}
            {!engine.isEliminated && engine.turnPhase === 'MOVING' && (
              <span className="game-status-text">
                <Footprints size={14} />
                <span>{engine.stepsRemaining} pasos disponibles</span>
              </span>
            )}
            {!engine.isEliminated && engine.turnPhase === 'TURN_DONE' && (
              <span>Movimiento finalizado</span>
            )}
          </span>
        </div>

        <div ref={zoomPopoverRef} className="game-zoom-wrap">
          <button
            type="button"
            className={`game-zoom-trigger ${zoomOpen ? 'game-zoom-trigger--open' : ''}`}
            onClick={() => setZoomOpen((prev) => !prev)}
            aria-expanded={zoomOpen}
            aria-label="Ajustar zoom del tablero"
            title="Ajustar zoom"
          >
            <Search size={15} />
            <span className="game-zoom-label">{Math.round(zoom * 100)}%</span>
          </button>

          {zoomOpen && (
            <div className="game-zoom-popover" role="dialog" aria-label="Control de zoom">
              <div className="game-zoom-popover-head">
                <span>Zoom</span>
                <strong>{Math.round(zoom * 100)}%</strong>
              </div>
              <input
                type="range"
                className="game-zoom-slider"
                min={0.35}
                max={2.4}
                step={0.05}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
              />
              <button
                type="button"
                className="game-zoom-preset-btn"
                onClick={() => setZoom(1)}
              >
                100%
              </button>
            </div>
          )}
        </div>
      </header>

      <aside ref={timeDeckRef} className="hud-time-deck" aria-label="Mazo de Tiempo">
        <IntrigueCard
          variant="time"
          size="xs"
          timeStep={engine.timeRevealed}
          maxTimeSteps={8}
        />
        <span className="hud-intrigue-remaining">
          {engine.intrigueDeck.length === 1
            ? 'queda 1 carta de intriga'
            : `quedan ${engine.intrigueDeck.length} cartas de intriga`}
        </span>
        {plusOneTarget === 'TIME' && <span className="hud-plus-one">+1</span>}
      </aside>

      <div
        className={`hud-dice-dock ${isDiceCentered ? 'hud-dice-dock--center' : 'hud-dice-dock--corner'}`}
      >
        <button
          type="button"
          className={`hud-dice-trigger ${engine.turnPhase === 'READY_TO_ROLL' && !engine.isEliminated
            ? 'hud-dice-trigger--active'
            : ''
            }`}
          onClick={engine.handleRollTurnDice}
          disabled={engine.turnPhase !== 'READY_TO_ROLL' || engine.isEliminated}
        >
          <div className="hud-dice-pair">
            <Dice3D
              value={engine.diceValues[0]}
              rolling={engine.turnPhase === 'ROLLING'}
              intrigueOnOne
              size="md"
              dieIndex={0}
              rollCount={engine.rollCount}
            />
            <Dice3D
              value={engine.diceValues[1]}
              rolling={engine.turnPhase === 'ROLLING'}
              size="md"
              dieIndex={1}
              rollCount={engine.rollCount}
            />
          </div>
          {engine.turnPhase === 'READY_TO_ROLL' && !engine.isEliminated && (
            <span className="hud-dice-prompt">Toca para lanzar</span>
          )}
        </button>
      </div>

      <GameBoard
        board={board}
        tokens={engine.tokens}
        myCharId={myCharId}
        reachableTiles={engine.reachableTiles}
        currentRoomId={myToken?.inRoomId ?? null}
        zoom={zoom}
        onZoomChange={setZoom}
        onCellClick={engine.handleCellClick}
        onEnterRoom={engine.handleEnterRoom}
        formatRoomName={formatRoomName}
      />

      {hasActionHud && (
        <div className="hud-action-dock" aria-label="Acciones de turno">
          {(engine.canShowRumorBtn || engine.canShowPassageBtn) && (
            <div className="hud-action-pair">
              {engine.canShowRumorBtn && (
                <button
                  type="button"
                  className="hud-action-btn hud-action-btn--rumor"
                  onClick={engine.handleOpenRumorFromHud}
                >
                  <Search size={15} />
                  <span>Iniciar Rumor</span>
                </button>
              )}

              {engine.canShowPassageBtn && (
                <button
                  type="button"
                  className="hud-action-btn hud-action-btn--passage"
                  onClick={engine.handleUseSecretPassage}
                >
                  <DoorOpen size={15} />
                  <span>Usar Pasadizo (-1)</span>
                </button>
              )}
            </div>
          )}

          {engine.canShowEndTurnBtn && (
            <div className="hud-end-turn-group">
              {engine.autoEndCountdown !== null && (
                <span className="hud-countdown-badge">
                  <Timer size={14} />
                  <span>Cierre en {engine.autoEndCountdown}s</span>
                </span>
              )}
              <button
                type="button"
                className="hud-action-btn hud-action-btn--end"
                onClick={engine.handleEndTurn}
              >
                <FlagOff size={15} />
                <span>Terminar Turno</span>
              </button>
            </div>
          )}
        </div>
      )}

      <footer className="hud-bottom-dock">
        <button
          type="button"
          className={`hud-notepad-card-btn ${activeDrawer === 'notes' ? 'hud-notepad-card-btn--active' : ''}`}
          onClick={() => handleDrawerToggle('notes')}
          aria-label="Abrir Bloc de Notas"
          title="Bloc de Notas"
        >
          <svg
            viewBox="0 0 120 120"
            className="hud-notepad-card-svg"
            aria-hidden="true"
          >
            <rect className="notepad-icon-bg" x="4" y="4" width="112" height="112" rx="18" />
            <rect className="notepad-icon-book" x="34" y="18" width="62" height="84" rx="9" />
            <rect className="notepad-icon-ring" x="19" y="27" width="21" height="9" rx="4.5" />
            <rect className="notepad-icon-ring" x="19" y="42" width="21" height="9" rx="4.5" />
            <rect className="notepad-icon-ring" x="19" y="57" width="21" height="9" rx="4.5" />
            <rect className="notepad-icon-ring" x="19" y="72" width="21" height="9" rx="4.5" />
            <rect className="notepad-icon-ring" x="19" y="87" width="21" height="9" rx="4.5" />
            <circle className="notepad-icon-lens-outer" cx="66" cy="58" r="21" />
            <circle className="notepad-icon-lens-inner" cx="66" cy="58" r="13.5" />
            <path className="notepad-icon-glint" d="M66 49.5 A8.5 8.5 0 0 1 74.5 58" />
            <path
              className="notepad-icon-handle"
              d="M81.5 73.5 L98.5 90.5 A6.2 6.2 0 0 1 89.7 99.3 L72.7 82.3 Z"
            />
          </svg>
        </button>

        <div ref={intrigueDeckRef} className="hud-intrigue-dock" aria-label="Mazo de Intriga">
          <IntrigueCard
            variant="back"
            size="xs"
            badgeText={String(engine.myIntrigueHand.length)}
            playable={engine.myIntrigueHand.length > 0}
            className={activeDrawer === 'intrigue' ? 'icard--open' : ''}
            onClick={() => handleDrawerToggle('intrigue')}
          />
          {plusOneTarget === 'ACTION' && <span className="hud-plus-one">+1</span>}
        </div>

        <div
          className={`hud-rumors-dock ${activeDrawer === 'rumors' ? 'hud-rumors-dock--open' : ''}`}
        >
          <RumorCard
            variant="back"
            size="xs"
            badgeText={String(myRumorCards.length)}
            selected={activeDrawer === 'rumors'}
            onClick={() => handleDrawerToggle('rumors')}
          />
        </div>

        <button
          type="button"
          className={`hud-side-btn hud-side-btn--icon ${activeDrawer === 'chat' ? 'hud-side-btn--active' : ''}`}
          onClick={() => handleDrawerToggle('chat')}
          aria-label="Abrir Chat"
          title="Chat"
        >
          <MessageSquare size={22} strokeWidth={2.2} aria-hidden="true" />
        </button>
      </footer>

      {suspectModalOpen && (
        <div
          className="game-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Tarjeta de ${myCharacterInfo.name}`}
          onClick={() => {
            setSuspectModalOpen(false);
            setSuspectCardFlipped(false);
          }}
        >
          <div
            className="game-modal-card game-suspect-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="game-suspect-modal-header">
              <h3 className="game-modal-title">{myCharacterInfo.name}</h3>
              <button
                type="button"
                className="game-drawer-close"
                onClick={() => {
                  setSuspectModalOpen(false);
                  setSuspectCardFlipped(false);
                }}
                aria-label="Cerrar tarjeta de personaje"
              >
                <X size={18} />
              </button>
            </div>

            <SuspectCard
              character={myCharacterInfo}
              isMine
              ownerName={identity?.name ?? 'Tú'}
              isFlipped={suspectCardFlipped}
              isReadyLocked
              hideSelectButton
              hideSelectionGlow
              onSelect={() => { }}
              onToggleFlip={() => setSuspectCardFlipped((prev) => !prev)}
              onOpenBio={() => {
                setSuspectModalOpen(false);
                setSuspectCardFlipped(false);
                setBioModalOpen(true);
              }}
            />
          </div>
        </div>
      )}

      <CharacterBioModal
        character={bioModalOpen ? myCharacterInfo : null}
        ownerName={identity?.name ?? 'Tú'}
        isMine
        onClose={() => setBioModalOpen(false)}
      />

      {(activeDrawer === 'notes' || closingDrawer === 'notes') && (
        <div
          className={`game-drawer game-drawer--notepad ${closingDrawer === 'notes' ? 'game-drawer--closing' : ''}`}
        >
          <div className="game-drawer-header">
            <div>
              <h2 className="game-drawer-title">Libreta de Pistas</h2>
              <p className="game-drawer-sub">
                Toca una pista para tacharla o volver a habilitarla
              </p>
            </div>
            <button
              type="button"
              className="game-drawer-close"
              onClick={closeDrawerAnimated}
              aria-label="Cerrar bloc de notas"
            >
              <X size={18} />
            </button>
          </div>

          <DetectiveNotepad
            rooms={activeRooms}
            marks={notesState}
            onMarksChange={handleNotesChange}
          />
        </div>
      )}

      {(activeDrawer === 'rumors' || closingDrawer === 'rumors') && (
        <div
          className={`game-drawer ${closingDrawer === 'rumors' ? 'game-drawer--closing' : ''}`}
        >
          <div className="game-drawer-header">
            <div>
              <h2 className="game-drawer-title">Tus Pistas</h2>
              <p className="game-drawer-sub">
                Solo tú puedes ver estas cartas (Por ahora)
              </p>
            </div>
            <button
              type="button"
              className="game-drawer-close"
              onClick={closeDrawerAnimated}
            >
              <X size={18} />
            </button>
          </div>
          <div className="hand-cards-grid">
            {myRumorCards.map((card) => (
              <RumorCard
                key={`${card.category}-${card.id}`}
                variant="front"
                card={card}
                size="md"
              />
            ))}
          </div>
        </div>
      )}

      {(activeDrawer === 'intrigue' || closingDrawer === 'intrigue') && (
        <div
          className={`game-drawer ${closingDrawer === 'intrigue' ? 'game-drawer--closing' : ''}`}
        >
          <div className="game-drawer-header">
            <h2 className="game-drawer-title">Cartas de Intriga</h2>
            <button
              type="button"
              className="game-drawer-close"
              onClick={closeDrawerAnimated}
              aria-label="Cerrar cartas de intriga"
            >
              <X size={18} />
            </button>
          </div>
          {engine.myIntrigueHand.length > 0 && (
            <div className="hand-cards-grid">
              {engine.myIntrigueHand.map((card) => (
                <IntrigueCard
                  key={card.id}
                  variant="action"
                  card={card}
                  size="sm"
                />
              ))}
            </div>
          )}
        </div>
      )}

      {(activeDrawer === 'chat' || closingDrawer === 'chat') && (
        <RoomChatDrawer
          messages={messages}
          chatInput={chatInput}
          onChatInputChange={setChatInput}
          onSendChat={handleSendChat}
          onClose={closeDrawerAnimated}
          isClosing={closingDrawer === 'chat'}
          playerLabel={chatAuthorLabel}
        />
      )}

      <RumorInquiryModal
        isOpen={Boolean(engine.inquiryModalState)}
        mode={engine.inquiryModalState?.mode ?? 'rumor'}
        roomCard={
          rumorDeck.find(
            (c) =>
              c.category === 'room' && c.id === engine.inquiryModalState?.roomId
          ) ?? null
        }
        availableRooms={engine.availableRoomsForInquiry}
        onClose={() => engine.setInquiryModalState(null)}
        onConfirm={engine.handleConfirmInquiry}
      />

      {engine.rumorResponseState && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card">
            <h3 className="game-modal-title">Resolución de Rumor</h3>
            <p className="game-modal-sub">
              {engine.rumorResponseState.active
                ? 'Consultando pistas de los demás jugadores...'
                : engine.rumorResponseState.resultText}
            </p>
            {!engine.rumorResponseState.active && (
              <button
                type="button"
                onClick={engine.dismissRumorResult}
                className="game-modal-btn game-modal-btn--primary"
              >
                Cerrar aviso
              </button>
            )}
          </div>
        </div>
      )}

      <IntrigueDrawOverlay
        isOpen={engine.intrigueFanOpen}
        deckCount={engine.intrigueDeck.length}
        timeTargetRef={timeDeckRef}
        intrigueTargetRef={intrigueDeckRef}
        onPickCard={engine.handlePickFanCard}
        onLandCard={handleLandDrawnCard}
        onFinish={() => engine.setIntrigueFanOpen(false)}
      />

      {engine.matchOutcome && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card">
            <h3 className="game-modal-title">
              {engine.matchOutcome === 'WON'
                ? '🏆 ¡Caso Resuelto!'
                : '💀 Has quedado eliminado'}
            </h3>
            <p className="game-modal-sub">
              {engine.matchOutcome === 'WON'
                ? 'Tu acusación coincide exactamente con el sobre confidencial.'
                : 'Tus cartas de intriga sin usar fueron descartadas. Conservas tus pistas privadas para seguir respondiendo rumores.'}
            </p>
            <button
              type="button"
              onClick={() => engine.setMatchOutcome(null)}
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