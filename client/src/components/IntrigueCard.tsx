import type { IntrigueCard as IntrigueCardData } from '../types/game';
import '../styles/IntrigueCard.css';

export type IntrigueCardVariant = 'back' | 'action' | 'time';
export type IntrigueCardSize = 'xs' | 'sm' | 'md' | 'lg';

interface IntrigueCardProps {
  variant: IntrigueCardVariant;
  card?: IntrigueCardData | null;
  size?: IntrigueCardSize;
  badgeText?: string;
  timeStep?: number;
  maxTimeSteps?: number;
  playable?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

/* Números romanos en orden horario, empezando por las XII */
const ROMAN_NUMERALS = [
  'XII',
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI'
] as const;

const CLOCK_CENTER_X = 45;
const CLOCK_CENTER_Y = 60;
const CLOCK_NUMERAL_RADIUS = 38;

function IntrigueQuestionMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="14 6 40 56"
      className={`icard-qmark ${className}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <path d="M18 22c1.2-8.2 7.8-13.5 16.4-13.2 8.9.3 15.2 5.8 14.7 13.8-.4 6.5-4.7 10.2-9.8 13.4-3.7 2.3-5.6 4.4-5.9 7.8h-7.8c-.2-5.6 2.3-9.5 7.4-12.7 4.2-2.7 6.8-4.9 7.1-8.6.3-3.8-2.5-6.7-6.8-6.9-4.2-.2-7.4 2.1-8.5 6.4L18 22z" />
      <path d="M25 51.5l11.5-3.2-2.2 7.6-10.5 2.4z" />
    </svg>
  );
}

/* Esfera con números romanos girados radialmente.
   En modo "ghost" solo se dibujan los números (fondo difuminado). */
function ClockFace({ ghost = false }: { ghost?: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`icard-clock ${ghost ? 'icard-clock--ghost' : ''}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {ROMAN_NUMERALS.map((numeral, index) => {
        const angle = index * 30;
        const radians = (angle * Math.PI) / 180;
        const x = (CLOCK_CENTER_X + CLOCK_NUMERAL_RADIUS * Math.sin(radians)).toFixed(1);
        const y = (CLOCK_CENTER_Y - CLOCK_NUMERAL_RADIUS * Math.cos(radians)).toFixed(1);

        return (
          <text
            key={numeral}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            transform={`rotate(${angle} ${x} ${y})`}
            className="icard-clock-num"
          >
            {numeral}
          </text>
        );
      })}

      {!ghost && (
        <>
          <line
            x1={CLOCK_CENTER_X}
            y1={CLOCK_CENTER_Y + 8}
            x2={CLOCK_CENTER_X}
            y2={CLOCK_CENTER_Y - 34}
            className="icard-clock-hand-min"
          />
          <line
            x1={CLOCK_CENTER_X + 6}
            y1={CLOCK_CENTER_Y - 1}
            x2={CLOCK_CENTER_X - 26}
            y2={CLOCK_CENTER_Y + 3}
            className="icard-clock-hand-hour"
          />
          <circle
            cx={CLOCK_CENTER_X}
            cy={CLOCK_CENTER_Y}
            r="3"
            className="icard-clock-cap"
          />
        </>
      )}
    </svg>
  );
}

export function IntrigueCard({
  variant,
  card,
  size = 'md',
  badgeText,
  timeStep,
  maxTimeSteps = 8,
  playable = false,
  onClick,
  disabled = false,
  className = ''
}: IntrigueCardProps) {
  const rootClasses = [
    'icard',
    `icard--${variant}`,
    `icard--${size}`,
    playable ? 'icard--playable' : '',
    disabled ? 'icard--disabled' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  const accessibleLabel =
    variant === 'back'
      ? 'Carta de intriga boca abajo'
      : (card?.title ?? (variant === 'time' ? 'Carta de Tiempo' : 'Carta de intriga'));

  const content = (
    <div className="icard-sheet">
      {variant === 'back' && (
        <>
          <div className="icard-dark-panel">
            <div className="icard-ghost">
              <ClockFace ghost />
            </div>
            <span className="icard-frame icard-frame--a" />
            <span className="icard-frame icard-frame--b" />
            <span className="icard-back-logo">CLUE</span>
          </div>
          <span className="icard-slash icard-slash--back" />
          <IntrigueQuestionMark className="icard-qmark--back" />
          {badgeText && <span className="icard-count-pill">{badgeText}</span>}
          <span className="icard-back-label">INTRIGA</span>
        </>
      )}

      {variant === 'action' && (
        <>
          <IntrigueQuestionMark className="icard-qmark--front" />
          <div className="icard-pane icard-pane--right">
            <div className="icard-note">
              <p className="icard-note-effect">
                {card?.description ?? 'Carta de acción táctica.'}
              </p>
              <strong className="icard-note-title">
                {card?.title ?? 'Intriga'}
              </strong>
            </div>
          </div>
          <span className="icard-slash icard-slash--action" />
        </>
      )}

      {variant === 'time' && (
        <>
          <div className="icard-pane icard-pane--dark">
            <div className="icard-ghost">
              <ClockFace ghost />
            </div>
          </div>
          <span className="icard-slash icard-slash--time" />
          <div className="icard-photo">
            <ClockFace />
          </div>
          {typeof timeStep === 'number' ? (
            <span className="icard-count-pill">
              {`${timeStep}/${maxTimeSteps}`}
            </span>
          ) : null}
        </>
      )}
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className={rootClasses}
        aria-label={accessibleLabel}
      >
        {content}
      </button>
    );
  }

  return (
    <article className={rootClasses} aria-label={accessibleLabel}>
      {content}
    </article>
  );
}