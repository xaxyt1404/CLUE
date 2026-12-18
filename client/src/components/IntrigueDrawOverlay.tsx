import { useEffect, useRef, useState } from 'react';
import { IntrigueCard } from './IntrigueCard';
import type { IntrigueCard as IntrigueCardData } from '../types/game';
import '../styles/IntrigueDrawOverlay.css';

interface IntrigueDrawOverlayProps {
  isOpen: boolean;
  deckCount: number;
  timeTargetRef: React.RefObject<HTMLElement | null>;
  intrigueTargetRef: React.RefObject<HTMLElement | null>;
  onPickCard: (pickIndex: number) => IntrigueCardData | null;
  onLandCard: (card: IntrigueCardData) => void;
  onFinish: () => void;
}

type Stage = 'fan' | 'centering' | 'flip' | 'flying';

interface FlightState {
  startX: number;
  startY: number;
  deltaX: number;
  deltaY: number;
  scaleX: number;
  scaleY: number;
}

export function IntrigueDrawOverlay({
  isOpen,
  deckCount,
  timeTargetRef,
  intrigueTargetRef,
  onPickCard,
  onLandCard,
  onFinish
}: IntrigueDrawOverlayProps) {
  const [stage, setStage] = useState<Stage>('fan');
  const [drawnCard, setDrawnCard] = useState<IntrigueCardData | null>(null);
  const [flight, setFlight] = useState<FlightState | null>(null);
  const [flightStarted, setFlightStarted] = useState(false);

  const cardWrapRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      setStage('fan');
      setDrawnCard(null);
      setFlight(null);
      setFlightStarted(false);
    }
    return clearTimers;
  }, [isOpen]);

  if (!isOpen) return null;

  const fanSlots = Math.min(5, Math.max(1, deckCount));

  const handleSelect = (idx: number) => {
    if (stage !== 'fan') return;
    const picked = onPickCard(idx);
    if (!picked) return;

    setDrawnCard(picked);
    setStage('centering');

    // 1) Entra al centro con zoom suave y, tras 120ms, inicia el flip 3D
    const flipStartTimer = window.setTimeout(() => {
      setStage('flip');
    }, 120);
    timersRef.current.push(flipStartTimer);

    const holdMs = picked.type === 'TIME' ? 1000 : 3000;

    // 2) Espera a que termine el flip (~620ms) + lectura (1s Tiempo / 3s Acción) y vuela al HUD
    const holdTimer = window.setTimeout(() => {
      const originEl = cardWrapRef.current;
      const targetEl =
        picked.type === 'TIME'
          ? timeTargetRef.current
          : intrigueTargetRef.current;

      if (originEl && targetEl) {
        const from = originEl.getBoundingClientRect();
        const to = targetEl.getBoundingClientRect();

        setFlight({
          startX: from.left,
          startY: from.top,
          deltaX: to.left + to.width / 2 - (from.left + from.width / 2),
          deltaY: to.top + to.height / 2 - (from.top + from.height / 2),
          scaleX: to.width / from.width,
          scaleY: to.height / from.height
        });
        setStage('flying');

        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            setFlightStarted(true);
          });
        });

        const landTimer = window.setTimeout(() => {
          onLandCard(picked);
          onFinish();
        }, 620);
        timersRef.current.push(landTimer);
      } else {
        onLandCard(picked);
        onFinish();
      }
    }, 120 + 620 + holdMs);

    timersRef.current.push(holdTimer);
  };

  return (
    <div
      className={`idraw-backdrop ${stage === 'flying' ? 'idraw-backdrop--fade' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Robar carta de intriga"
    >
      {stage === 'fan' && (
        <div className="idraw-panel">
          <h2 className="idraw-title">Elige una carta de intriga</h2>
          <p className="idraw-sub">Faltan {deckCount} en el mazo</p>
          <div className="idraw-fan">
            {Array.from({ length: fanSlots }).map((_, idx) => (
              <div key={idx} className={`idraw-fan-slot idraw-fan-slot--${idx}`}>
                <IntrigueCard
                  variant="back"
                  size="md"
                  onClick={() => handleSelect(idx)}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {stage !== 'fan' && drawnCard && (
        <div
          ref={cardWrapRef}
          className={[
            'idraw-stage-card',
            stage === 'centering' ? 'idraw-stage-card--centering' : '',
            stage === 'flip' ? 'idraw-stage-card--revealed' : '',
            stage === 'flying' ? 'idraw-stage-card--flying' : ''
          ]
            .filter(Boolean)
            .join(' ')}
          style={
            stage === 'flying' && flight
              ? {
                position: 'fixed',
                left: flight.startX,
                top: flight.startY,
                margin: 0,
                transform: flightStarted
                  ? `translate3d(${flight.deltaX}px, ${flight.deltaY}px, 0) scale(${flight.scaleX}, ${flight.scaleY})`
                  : 'translate3d(0, 0, 0) scale(1.1)',
                opacity: flightStarted ? 0.92 : 1
              }
              : undefined
          }
        >
          <div
            className={`idraw-flipper ${stage === 'flip' || stage === 'flying' ? 'idraw-flipper--flipped' : ''
              }`}
          >
            <div className="idraw-face idraw-face--back">
              <IntrigueCard variant="back" size="lg" />
            </div>
            <div className="idraw-face idraw-face--front">
              <IntrigueCard
                variant={drawnCard.type === 'TIME' ? 'time' : 'action'}
                card={drawnCard}
                size="lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}