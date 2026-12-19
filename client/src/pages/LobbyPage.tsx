import { useState, useMemo, useRef, useEffect, type ReactNode } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Check,
  QrCode,
  HelpCircle,
  Users,
  Crown,
  UserPlus,
  Sparkles,
  MapPin,
  Waves,
  Play,
  CheckCircle2,
  Circle,
  RotateCcw,
  ArrowRight
} from 'lucide-react';
import { usePlayerIdentity } from '../hooks/usePlayerIdentity';
import { CHARACTERS, MAP_OPTIONS } from '../types/game';
import { RulesModal } from '../components/RulesModal';
import { QrInviteModal } from '../components/QrInviteModal';
import { MapPreviewModal } from '../components/MapPreviewModal';
import { CharacterBioModal } from '../components/CharacterBioModal';
import { Dice3D } from '../components/Dice3D';
import { SuspectCard } from '../components/SuspectCard';
import '../styles/LobbyPage.css';

interface LobbyPlayer {
  id: string;
  name: string;
  isHost: boolean;
  isBot?: boolean;
  characterId: string | null;
  votedMapId: string | null;
  isReady: boolean;
  diceRoll: [number, number] | null;
  isRollingDice?: boolean;
}

export interface TurnOrderEntry {
  playerId: string;
  name: string;
  characterId: string | null;
  total: number;
  isBot?: boolean;
  isHost: boolean;
}

export interface GameHandoffState {
  mapId: string;
  myCharacterId: string;
  players: {
    id: string;
    name: string;
    isHost: boolean;
    isBot?: boolean;
    characterId: string | null;
    total: number;
  }[];
  turnOrder: TurnOrderEntry[];
}

const BOT_NAMES = ['Camila', 'Mateo', 'Valeria', 'Sebastián', 'Sofía', 'Andrés', 'Lucía'];
const DICE_ROLL_DURATION_MS = 2000;

export function LobbyPage() {
  const { roomCode = 'ABCDEF' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { identity } = usePlayerIdentity();

  const currentUserId = identity?.id ?? 'local-guest';
  const currentUserName = identity?.name ?? 'Detective';
  const isHost = searchParams.get('host') === 'true';

  const [players, setPlayers] = useState<LobbyPlayer[]>([
    {
      id: currentUserId,
      name: currentUserName,
      isHost: true,
      characterId: null,
      votedMapId: null,
      isReady: false,
      diceRoll: null,
      isRollingDice: false
    }
  ]);

  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const [bioModalCharId, setBioModalCharId] = useState<string | null>(null);
  const [previewMapId, setPreviewMapId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [isRollingOrder, setIsRollingOrder] = useState(false);

  const rollTimersRef = useRef<number[]>([]);

  const hasOpenModal =
    Boolean(bioModalCharId) || Boolean(previewMapId) || qrOpen || rulesOpen || isRollingOrder;

  useEffect(() => {
    if (!hasOpenModal) return;

    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');

    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    const prevRootOverflow = root?.style.overflow ?? '';

    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    if (root) root.style.overflow = 'hidden';

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      if (root) root.style.overflow = prevRootOverflow;
    };
  }, [hasOpenModal]);

  useEffect(() => {
    return () => {
      rollTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const me = players.find((p) => p.id === currentUserId);

  const handleCopyCode = async () => {
    await navigator.clipboard.writeText(roomCode.toUpperCase());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSelectCharacter = (charId: string) => {
    if (me?.isReady) return;

    const takenByOther = players.some((p) => p.characterId === charId && p.id !== currentUserId);
    if (takenByOther) return;

    setPlayers((prev) =>
      prev.map((p) => (p.id === currentUserId ? { ...p, characterId: charId } : p))
    );
  };

  const handleToggleCardFlip = (charId: string) => {
    setFlippedCards((prev) => ({ ...prev, [charId]: !prev[charId] }));
  };

  const allCardsFlipped = CHARACTERS.every((c) => Boolean(flippedCards[c.id]));

  const handleFlipAllCards = () => {
    const nextValue = !allCardsFlipped;
    const nextMap: Record<string, boolean> = {};
    CHARACTERS.forEach((c) => {
      nextMap[c.id] = nextValue;
    });
    setFlippedCards(nextMap);
  };

  const handleVoteMap = (mapId: string) => {
    if (me?.isReady) return;
    setPlayers((prev) =>
      prev.map((p) => (p.id === currentUserId ? { ...p, votedMapId: mapId } : p))
    );
  };

  const canToggleReady = useMemo(() => {
    if (!me) return false;
    if (me.isReady) return true;
    if (!me.characterId || !me.votedMapId) return false;

    const charConflict = players.some(
      (p) => p.id !== currentUserId && p.characterId === me.characterId
    );
    return !charConflict;
  }, [me, players, currentUserId]);

  const handleToggleReady = () => {
    if (!canToggleReady) return;
    setPlayers((prev) =>
      prev.map((p) => (p.id === currentUserId ? { ...p, isReady: !p.isReady } : p))
    );
  };

  const handleAddSimulatedPlayer = () => {
    if (players.length >= 8) return;
    const usedCharIds = new Set(players.map((p) => p.characterId).filter(Boolean));
    const availableChars = CHARACTERS.filter((c) => !usedCharIds.has(c.id));
    const randomChar = availableChars[Math.floor(Math.random() * availableChars.length)];
    const botName = BOT_NAMES[(players.length - 1) % BOT_NAMES.length];

    setPlayers((prev) => [
      ...prev,
      {
        id: `bot-${crypto.randomUUID()}`,
        name: botName,
        isHost: false,
        isBot: true,
        characterId: randomChar?.id ?? null,
        votedMapId: 'mansion',
        isReady: true,
        diceRoll: null,
        isRollingDice: false
      }
    ]);
  };

  const startValidation = useMemo(() => {
    if (players.length < 3) {
      return { valid: false, reason: 'Se necesitan al menos 3 jugadores en la sala.' };
    }
    const missingMapVote = players.some((p) => !p.votedMapId);
    if (missingMapVote) {
      return { valid: false, reason: 'Todos los jugadores deben votar por un escenario.' };
    }
    const missingCharacter = players.some((p) => !p.characterId);
    if (missingCharacter) {
      return { valid: false, reason: 'Todos los jugadores deben elegir un sospechoso.' };
    }
    const notAllReady = players.some((p) => !p.isReady);
    if (notAllReady) {
      return { valid: false, reason: 'Esperando a que todos presionen "Listo".' };
    }
    return { valid: true, reason: '' };
  }, [players]);

  const rollPlayerDiceWithAnimation = (playerId: string) => {
    const d1 = Math.ceil(Math.random() * 6);
    const d2 = Math.ceil(Math.random() * 6);

    setPlayers((prev) =>
      prev.map((p) =>
        p.id === playerId ? { ...p, diceRoll: [d1, d2], isRollingDice: true } : p
      )
    );

    const timerId = window.setTimeout(() => {
      setPlayers((prev) =>
        prev.map((p) => (p.id === playerId ? { ...p, isRollingDice: false } : p))
      );
    }, DICE_ROLL_DURATION_MS);

    rollTimersRef.current.push(timerId);
  };

  const handleStartOrderRoll = () => {
    if (!startValidation.valid) return;

    setPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        diceRoll: null,
        isRollingDice: false
      }))
    );

    setIsRollingOrder(true);

    window.requestAnimationFrame(() => {
      players.forEach((p) => {
        if (p.isBot) {
          rollPlayerDiceWithAnimation(p.id);
        }
      });
    });
  };

  const handleCancelOrderRoll = () => {
    if (!isHost) return;
    rollTimersRef.current.forEach((id) => window.clearTimeout(id));
    rollTimersRef.current = [];
    setPlayers((prev) =>
      prev.map((p) => ({
        ...p,
        diceRoll: null,
        isRollingDice: false
      }))
    );
    setIsRollingOrder(false);
  };

  const handleRollMyDice = () => {
    if (!me || me.diceRoll !== null || me.isRollingDice) return;
    rollPlayerDiceWithAnimation(currentUserId);
  };

  const sortedByRoll = useMemo(() => {
    return [...players].sort((a, b) => {
      const sumA = a.diceRoll ? a.diceRoll[0] + a.diceRoll[1] : -1;
      const sumB = b.diceRoll ? b.diceRoll[0] + b.diceRoll[1] : -1;
      return sumB - sumA;
    });
  }, [players]);

  const allRolled = players.every((p) => p.diceRoll !== null && !p.isRollingDice);

  const winningMap = useMemo(() => {
    const counts: Record<string, number> = {};
    players.forEach((p) => {
      if (p.votedMapId) counts[p.votedMapId] = (counts[p.votedMapId] ?? 0) + 1;
    });
    return MAP_OPTIONS.reduce(
      (best, curr) => ((counts[curr.id] ?? 0) > (counts[best.id] ?? 0) ? curr : best),
      MAP_OPTIONS[0]
    );
  }, [players]);

  const handleEnterGame = () => {
    const turnOrder: TurnOrderEntry[] = sortedByRoll.map((p) => ({
      playerId: p.id,
      name: p.name,
      characterId: p.characterId,
      total: p.diceRoll ? p.diceRoll[0] + p.diceRoll[1] : 0,
      isBot: p.isBot,
      isHost: p.isHost
    }));

    const payload: GameHandoffState = {
      mapId: winningMap.id,
      myCharacterId: me?.characterId ?? 'scarlett',
      players: turnOrder.map((entry) => ({
        id: entry.playerId,
        name: entry.name,
        isHost: entry.isHost,
        isBot: entry.isBot,
        characterId: entry.characterId,
        total: entry.total
      })),
      turnOrder
    };

    try {
      sessionStorage.setItem(
        `clue:game-handoff:${roomCode.toUpperCase()}`,
        JSON.stringify(payload)
      );
    } catch {
      // Ignorar errores de almacenamiento en modo privado
    }

    navigate(`/game/${roomCode}?map=${winningMap.id}`, { state: payload });
  };

  let actionHint: ReactNode = null;
  if (!me?.isReady && !canToggleReady) {
    actionHint = 'Elige un sospechoso disponible y vota un escenario para marcarte como Listo.';
  } else if (isHost) {
    actionHint = startValidation.valid ? (
      <>
        Escenario elegido: <strong>{winningMap.name}</strong>
      </>
    ) : (
      startValidation.reason
    );
  }

  const bioModalCharacter = useMemo(
    () => CHARACTERS.find((c) => c.id === bioModalCharId) ?? null,
    [bioModalCharId]
  );

  const bioModalOwner = bioModalCharId
    ? players.find((p) => p.characterId === bioModalCharId)
    : undefined;

  return (
    <div className="lobby-page">
      <div className="lobby-bg-glow" />

      <header className="lobby-header">
        <div className="lobby-header-left">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="lobby-back-btn"
            aria-label="Salir de la sala"
          >
            <ArrowLeft size={18} />
          </button>

          <div className="lobby-room-badge">
            <span className="lobby-room-label">Sala</span>
            <span className="lobby-room-code">{roomCode.toUpperCase()}</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="lobby-copy-btn"
              aria-label="Copiar código de sala"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              className="lobby-copy-btn"
              aria-label="Mostrar código QR de la sala"
            >
              <QrCode size={14} />
              <span>QR</span>
            </button>
          </div>
        </div>

        <div className="lobby-header-right">
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="lobby-icon-btn"
            aria-label="Reglas"
          >
            <HelpCircle size={16} className="lobby-panel-icon" />
            <span>Reglas</span>
          </button>
        </div>
      </header>

      <main className="lobby-main">
        <section className="lobby-panel lobby-panel--guests">
          <div className="lobby-panel-header">
            <h2 className="lobby-panel-title">
              <Users size={16} className="lobby-panel-icon" />
              <span>Invitados</span>
            </h2>
            <span className="lobby-count-pill">{players.length}/8</span>
          </div>

          <div className="lobby-players-list">
            {players.map((player) => {
              const char = CHARACTERS.find((c) => c.id === player.characterId);
              const isMe = player.id === currentUserId;

              return (
                <div
                  key={player.id}
                  className={`lobby-player-item ${isMe ? 'lobby-player-item--me' : ''}`}
                >
                  <div className="lobby-player-info">
                    <span
                      className={`lobby-player-dot ${char ? `char-bg--${char.id}` : 'lobby-player-dot--unassigned'
                        }`}
                    />
                    <div className="lobby-player-texts">
                      <div className="lobby-player-name">
                        <span>{player.name}</span>
                        {player.isHost && <Crown size={13} className="lobby-crown-icon" />}
                      </div>
                      <div className="lobby-player-char">
                        {char ? char.name : 'Sin sospechoso'}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`lobby-player-badge ${player.isReady
                        ? 'lobby-player-badge--ready'
                        : 'lobby-player-badge--waiting'
                      }`}
                  >
                    {player.isReady ? 'Listo' : 'Pendiente'}
                  </span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddSimulatedPlayer}
            disabled={players.length >= 8}
            className="lobby-sim-btn"
          >
            <UserPlus size={15} />
            <span>Invitado de prueba</span>
          </button>
        </section>

        <section className="lobby-panel lobby-panel--suspects">
          <div className="lobby-panel-header">
            <h2 className="lobby-panel-title">
              <Sparkles size={16} className="lobby-panel-icon" />
              <span>Elige tu Sospechoso</span>
            </h2>
            <button
              type="button"
              onClick={handleFlipAllCards}
              className="lobby-flip-all-btn"
            >
              <RotateCcw size={12} />
              <span>{allCardsFlipped ? 'Ver frentes' : 'Voltear todas'}</span>
            </button>
          </div>

          <div className="lobby-chars-grid">
            {CHARACTERS.map((char) => {
              const owner = players.find((p) => p.characterId === char.id);
              const isMine = owner?.id === currentUserId;

              return (
                <SuspectCard
                  key={char.id}
                  character={char}
                  isMine={isMine}
                  ownerName={owner ? owner.name : null}
                  isFlipped={Boolean(flippedCards[char.id])}
                  isReadyLocked={Boolean(me?.isReady)}
                  onSelect={() => handleSelectCharacter(char.id)}
                  onToggleFlip={() => handleToggleCardFlip(char.id)}
                  onOpenBio={() => setBioModalCharId(char.id)}
                />
              );
            })}
          </div>
        </section>

        <section className="lobby-panel lobby-panel--scenarios">
          <div className="lobby-panel-header">
            <h2 className="lobby-panel-title">
              <MapPin size={16} className="lobby-panel-icon" />
              <span>Votar Escenario</span>
            </h2>
          </div>

          <div className="lobby-maps-list">
            {MAP_OPTIONS.map((map) => {
              const votes = players.filter((p) => p.votedMapId === map.id).length;
              const isVotedByMe = me?.votedMapId === map.id;

              return (
                <div
                  key={map.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleVoteMap(map.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleVoteMap(map.id);
                    }
                  }}
                  className={`lobby-map-card ${isVotedByMe ? 'lobby-map-card--voted' : ''}`}
                >
                  <div className="lobby-map-top">
                    <span className="lobby-map-name">{map.name}</span>
                    <span className="lobby-map-votes">
                      {votes} {votes === 1 ? 'voto' : 'votos'}
                    </span>
                  </div>
                  <p className="lobby-map-sub">{map.subtitle}</p>
                  <div className="lobby-map-bottom">
                    <span className="lobby-map-pool">
                      <Waves size={13} className="lobby-panel-icon" />
                      <span>{map.poolLocation}</span>
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewMapId(map.id);
                      }}
                      className="lobby-map-preview-btn"
                      aria-label={`Ver mapa de ${map.name}`}
                    >
                      <span>Ver</span>
                      <ArrowRight size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="lobby-actions">
        <div className="lobby-actions-inner">
          {actionHint && (
            <p className="lobby-validation-msg" aria-live="polite">
              {actionHint}
            </p>
          )}

          <div className="lobby-actions-buttons">
            <button
              type="button"
              onClick={handleToggleReady}
              disabled={!canToggleReady}
              className={`lobby-ready-btn ${me?.isReady ? 'lobby-ready-btn--active' : ''}`}
            >
              {me?.isReady ? <CheckCircle2 size={17} /> : <Circle size={17} />}
              <span>{me?.isReady ? 'Listo (Cancelar)' : 'Marcar como Listo'}</span>
            </button>

            {isHost && (
              <button
                type="button"
                onClick={handleStartOrderRoll}
                disabled={!startValidation.valid}
                className="lobby-start-btn"
              >
                <Play size={17} />
                <span>Iniciar Partida</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {isRollingOrder && (
        <div className="roll-backdrop">
          <div className="roll-modal">
            <div className="roll-header">
              <h2 className="roll-title">Sorteo de Orden Circular</h2>
              <p className="roll-subtitle">
                Toca tus dados para lanzarlos. El puntaje más alto inicia la partida.
              </p>
            </div>

            <div className="roll-grid">
              {players.map((player) => {
                const isMe = player.id === currentUserId;
                const char = CHARACTERS.find((c) => c.id === player.characterId);
                const isRolling = Boolean(player.isRollingDice);
                const canClick = isMe && player.diceRoll === null && !isRolling;
                const total =
                  player.diceRoll && !isRolling
                    ? player.diceRoll[0] + player.diceRoll[1]
                    : null;

                return (
                  <div
                    key={player.id}
                    className={`roll-player-card ${isMe ? 'roll-player-card--me' : ''}`}
                  >
                    <div className="roll-player-meta">
                      <div className="roll-player-name">{player.name}</div>
                      <div className="roll-player-char">{char?.name}</div>
                    </div>

                    <button
                      type="button"
                      onClick={canClick ? handleRollMyDice : undefined}
                      disabled={!canClick}
                      className={`roll-dice-btn ${canClick ? 'roll-dice-btn--active' : ''}`}
                      title={canClick ? 'Haz clic para lanzar tus dados' : undefined}
                    >
                      <Dice3D
                        value={player.diceRoll ? player.diceRoll[0] : null}
                        rolling={isRolling}
                        intrigueOnOne={false}
                        dieIndex={0}
                      />
                      <Dice3D
                        value={player.diceRoll ? player.diceRoll[1] : null}
                        rolling={isRolling}
                        intrigueOnOne={false}
                        dieIndex={1}
                      />
                      <span className="roll-total">{total !== null ? total : '--'}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {allRolled && (
              <div className="roll-footer">
                <div className="roll-order-summary">
                  Orden de turnos:{' '}
                  <strong>
                    {sortedByRoll
                      .map((p, idx) => `${idx + 1}. ${p.name} (${p.diceRoll![0] + p.diceRoll![1]})`)
                      .join(' → ')}
                  </strong>
                </div>

                <div className="roll-footer-actions">
                  {isHost && (
                    <button
                      type="button"
                      onClick={handleCancelOrderRoll}
                      className="roll-back-lobby-btn"
                    >
                      <RotateCcw size={16} />
                      <span>Volver al Lobby</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleEnterGame}
                    className="roll-continue-btn"
                  >
                    Entrar al Tablero ({winningMap.name})
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <CharacterBioModal
        character={bioModalCharacter}
        ownerName={bioModalOwner?.name ?? null}
        isMine={bioModalOwner?.id === currentUserId}
        onClose={() => setBioModalCharId(null)}
        onSelectCharacter={me?.isReady ? undefined : handleSelectCharacter}
      />

      <MapPreviewModal
        initialMapId={previewMapId}
        votedMapId={me?.votedMapId ?? null}
        canVote={!me?.isReady}
        onVoteMap={handleVoteMap}
        onClose={() => setPreviewMapId(null)}
      />
      <QrInviteModal isOpen={qrOpen} roomCode={roomCode} onClose={() => setQrOpen(false)} />
      <RulesModal isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}