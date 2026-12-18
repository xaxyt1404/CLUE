import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  useParams,
  useLocation,
  useNavigate,
  useSearchParams
} from 'react-router-dom';
import {
  MessageSquare,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  Send,
  X,
  Footprints,
  Search,
  DoorOpen,
  FlagOff,
  Timer
} from 'lucide-react';
import { getBoardByMapId } from '../data/boards';
import { usePlayerIdentity } from '../hooks/usePlayerIdentity';
import {
  useGameEngine,
  formatRoomName,
  type ChatMessage
} from '../hooks/useGameEngine';
import { GameBoard } from '../components/GameBoard';
import { Dice3D } from '../components/Dice3D';
import { IntrigueCard } from '../components/IntrigueCard';
import { RumorCard } from '../components/RumorCard';
import { RumorInquiryModal } from '../components/RumorInquiryModal';
import { DetectiveNotepad, type NotepadMarks } from '../components/DetectiveNotepad';
import { buildRumorDeck, type RumorCardData } from '../types/rumorCards';
import { RoomChatDrawer } from '../components/RoomChatDrawer';
import '../styles/GamePage.css';

type DrawerType = 'none' | 'notes' | 'rumors' | 'intrigue' | 'chat';

const DRAWER_CLOSE_MS = 200;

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

  const navState = (location.state as GameLocationState | null) ?? {};
  const mapId = searchParams.get('map') ?? navState.mapId ?? 'mansion';
  const board = useMemo(() => getBoardByMapId(mapId), [mapId]);
  const myCharId = navState.myCharacterId ?? 'scarlett';

  const roomNames = useMemo(
    () => (board.rooms ?? []).map((r) => formatRoomName(r)),
    [board.rooms]
  );

  const rumorDeck = useMemo(() => {
    const activeRooms = (board.rooms ?? []).map((room) => ({
      id: room.id,
      name: formatRoomName(room)
    }));
    return buildRumorDeck(mapId, activeRooms);
  }, [board.rooms, mapId]);

  const myRumorCards = useMemo<RumorCardData[]>(() => {
    const suspect =
      rumorDeck.find((c) => c.category === 'suspect' && c.id === 'mustard') ??
      rumorDeck.find((c) => c.category === 'suspect');
    const weapon = rumorDeck.find((c) => c.category === 'weapon');
    const room = rumorDeck.find((c) => c.category === 'room');
    return [suspect, weapon, room].filter((c): c is RumorCardData => Boolean(c));
  }, [rumorDeck]);

  const [zoom, setZoom] = useState<number>(1);
  const [activeDrawer, setActiveDrawer] = useState<DrawerType>('none');
  const [closingDrawer, setClosingDrawer] = useState<DrawerType>('none');
  const drawerTimerRef = useRef<number | null>(null);
  const [notesState, setNotesState] = useState<NotepadMarks>({});

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'm1',
      sender: 'Mesa',
      text: `Partida iniciada en ${board.name}. Toca los dados para comenzar tu turno.`,
      system: true
    }
  ]);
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

  useEffect(() => () => clearDrawerTimer(), [clearDrawerTimer]);

  const engine = useGameEngine({
    board,
    rumorDeck,
    myCharId,
    playerLabel: identity?.name ?? 'Jugador',
    onBeforeRoll: closeDrawerImmediate,
    onAppendMessage: appendMessage
  });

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
      sender: identity?.name ?? engine.myChar.name,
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
          <span className={`game-status-dot char-bg--${engine.myChar.id}`} />
          <span className="game-status-text">
            {engine.isEliminated && <span>Eliminado • Respondiendo rumores</span>}
            {!engine.isEliminated && engine.turnPhase === 'READY_TO_ROLL' && (
              <span>Tu turno ({engine.myChar.name}) • Toca los dados</span>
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

        <div className="game-zoom-controls">
          <button
            type="button"
            className="game-zoom-btn"
            onClick={() =>
              setZoom((z) => Math.max(0.35, +(z - 0.15).toFixed(2)))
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
              setZoom((z) => Math.min(2.4, +(z + 0.15).toFixed(2)))
            }
            aria-label="Acercar tablero"
          >
            <ZoomIn size={15} />
          </button>
        </div>
      </header>

      <aside className="hud-time-deck" aria-label="Mazo de Tiempo">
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
      </aside>

      <div
        className={`hud-dice-dock ${isDiceCentered ? 'hud-dice-dock--center' : 'hud-dice-dock--corner'
          }`}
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
          className={`hud-notepad-card-btn ${activeDrawer === 'notes' ? 'hud-notepad-card-btn--active' : ''
            }`}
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

        <div className="hud-intrigue-dock" aria-label="Mazo de Intriga">
          <IntrigueCard
            variant="back"
            size="xs"
            badgeText={String(engine.myIntrigueHand.length)}
            playable={engine.myIntrigueHand.length > 0}
            className={activeDrawer === 'intrigue' ? 'icard--open' : ''}
            onClick={() => handleDrawerToggle('intrigue')}
          />
        </div>

        <div
          className={`hud-rumors-dock ${activeDrawer === 'rumors' ? 'hud-rumors-dock--open' : ''
            }`}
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
          className={`hud-side-btn hud-side-btn--icon ${activeDrawer === 'chat' ? 'hud-side-btn--active' : ''
            }`}
          onClick={() => handleDrawerToggle('chat')}
          aria-label="Abrir Chat"
          title="Chat"
        >
          <MessageSquare size={18} />
        </button>
      </footer>

      {(activeDrawer === 'notes' || closingDrawer === 'notes') && (
        <div
          className={`game-drawer game-drawer--notepad ${closingDrawer === 'notes' ? 'game-drawer--closing' : ''
            }`}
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
            rooms={roomNames}
            marks={notesState}
            onMarksChange={setNotesState}
          />
        </div>
      )}

      {(activeDrawer === 'rumors' || closingDrawer === 'rumors') && (
        <div
          className={`game-drawer ${closingDrawer === 'rumors' ? 'game-drawer--closing' : ''
            }`}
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
          className={`game-drawer ${closingDrawer === 'intrigue' ? 'game-drawer--closing' : ''
            }`}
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
          playerLabel={identity?.name ?? engine.myChar.name}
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

      {engine.intrigueFanOpen && (
        <div className="game-modal-backdrop">
          <div className="game-modal-card">
            <h3 className="game-modal-title">Roba una Carta de Intriga</h3>

            {!engine.revealedDrawnCard ? (
              <div className="intrigue-fan-row">
                {engine.intrigueDeck.slice(0, 5).map((_, idx) => (
                  <IntrigueCard
                    key={idx}
                    variant="back"
                    size="md"
                    className={`intrigue-fan-card intrigue-fan-card--${idx}`}
                    onClick={() => engine.handlePickFanCard(idx)}
                  />
                ))}
              </div>
            ) : (
              <div className="intrigue-revealed-stage">
                <IntrigueCard
                  variant={
                    engine.revealedDrawnCard.type === 'TIME' ? 'time' : 'action'
                  }
                  card={engine.revealedDrawnCard}
                  size="lg"
                  timeStep={
                    engine.revealedDrawnCard.type === 'TIME'
                      ? engine.timeRevealed
                      : undefined
                  }
                />
                <button
                  type="button"
                  onClick={() => engine.setIntrigueFanOpen(false)}
                  className="game-modal-btn game-modal-btn--primary"
                >
                  Aceptar
                </button>
              </div>
            )}
          </div>
        </div>
      )}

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