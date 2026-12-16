import { useState } from 'react';
import type { RumorCardData, RumorCategory } from '../types/rumorCards';
import '../styles/RumorCard.css';

export type RumorCardVariant = 'front' | 'back';
export type RumorCardSize = 'xs' | 'sm' | 'md' | 'lg';

interface RumorCardProps {
  variant: RumorCardVariant;
  card?: RumorCardData | null;
  size?: RumorCardSize;
  /** Texto del contador en el dorso (por ejemplo, cartas restantes) */
  badgeText?: string;
  /** Resalta la carta (por ejemplo, la elegida al formular un rumor) */
  selected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}

const CATEGORY_LABELS: Record<RumorCategory, string> = {
  suspect: 'Sospechoso',
  weapon: 'Arma',
  room: 'Habitación'
};

function RumorQuestionMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="14 6 40 56"
      className={`rcard-glyph ${className}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <path d="M18 22c1.2-8.2 7.8-13.5 16.4-13.2 8.9.3 15.2 5.8 14.7 13.8-.4 6.5-4.7 10.2-9.8 13.4-3.7 2.3-5.6 4.4-5.9 7.8h-7.8c-.2-5.6 2.3-9.5 7.4-12.7 4.2-2.7 6.8-4.9 7.1-8.6.3-3.8-2.5-6.7-6.8-6.9-4.2-.2-7.4 2.1-8.5 6.4L18 22z" />
      <path d="M25 51.5l11.5-3.2-2.2 7.6-10.5 2.4z" />
    </svg>
  );
}

/* Foto de la carta. Si falta el archivo, muestra un placeholder gris */
function RumorPhoto({ card }: { card: RumorCardData }) {
  const [failed, setFailed] = useState(false);

  if (!card.image || failed) {
    return <div className="rcard-placeholder" aria-hidden="true" />;
  }

  return (
    <img
      className={`rcard-photo-img rcard-photo-img--${card.category}`}
      src={card.image}
      alt=""
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

export function RumorCard({
  variant,
  card,
  size = 'md',
  badgeText,
  selected = false,
  onClick,
  disabled = false,
  className = ''
}: RumorCardProps) {
  /* Los sospechosos usan su propio color; armas y habitaciones, uno de categoría */
  const tone = card
    ? card.category === 'suspect'
      ? card.id
      : card.category
    : 'back';

  const rootClasses = [
    'rcard',
    `rcard--${variant}`,
    `rcard--${size}`,
    variant === 'front' ? `rcard--${tone}` : '',
    selected ? 'rcard--selected' : '',
    disabled ? 'rcard--disabled' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  const accessibleLabel =
    variant === 'back' || !card
      ? 'Carta de rumor boca abajo'
      : `${CATEGORY_LABELS[card.category]}: ${card.name}`;

  const content = (
    <div className="rcard-sheet">
      {variant === 'back' && (
        <>
          <div className="rcard-back-left">
            <span className="rcard-frame rcard-frame--a" />
            <span className="rcard-frame rcard-frame--b" />
            <span className="rcard-back-logo">CLUE</span>
          </div>
          <div className="rcard-back-right" />
          <div className="rcard-back-mark">
            <RumorQuestionMark className="rcard-back-qmark" />
            <span className="rcard-back-title">RUMOR</span>
          </div>
          {badgeText && <span className="rcard-back-count">{badgeText}</span>}
        </>
      )}

      {variant === 'front' && card && (
        <>
          <div className="rcard-photo">
            <RumorPhoto card={card} />
          </div>
          <div className="rcard-lower rcard-tint" />
          <span className="rcard-slash" />
          <div className="rcard-note rcard-tint">
            <span className="rcard-note-category">
              {CATEGORY_LABELS[card.category]}
            </span>
            <strong className="rcard-note-name">{card.name}</strong>
          </div>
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
        aria-pressed={variant === 'front' ? selected : undefined}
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
