import { useState } from 'react';
import { Check, BookOpen, Lock } from 'lucide-react';
import type { CharacterInfo } from '../types/game';
import '../styles/SuspectCard.css';

interface SuspectCardProps {
  character: CharacterInfo;
  isMine: boolean;
  ownerName: string | null;
  isFlipped: boolean;
  isReadyLocked?: boolean;
  hideSelectButton?: boolean;
  hideSelectionGlow?: boolean;
  onSelect: () => void;
  onToggleFlip: () => void;
  onOpenBio: () => void;
}

function DetailedStudioPortrait({ charId }: { charId: string }) {
  return (
    <svg
      viewBox="0 0 180 210"
      className="pcard-portrait-svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="pcard-studio-grad" cx="45%" cy="35%" r="70%">
          <stop offset="0%" className="pcard-stop-studio-hi" />
          <stop offset="100%" className="pcard-stop-studio-lo" />
        </radialGradient>
      </defs>

      <rect width="180" height="210" fill="url(#pcard-studio-grad)" />

      {/* SRTA. ESCARLATA */}
      {charId === 'scarlett' && (
        <g>
          <path
            d="M44,68 C38,24 146,24 140,74 C144,118 136,162 126,184 L50,184 C40,158 38,112 44,68 Z"
            className="pcard-fill-hair-black"
          />
          <path
            d="M52,58 C64,34 118,34 128,62 C116,44 68,44 52,58 Z"
            className="pcard-fill-hair-black-hi"
          />
          <path
            d="M24,210 C30,158 58,146 90,146 C122,146 150,158 156,210 Z"
            className="pcard-fill-scarlett"
          />
          <path
            d="M77,118 L103,118 L107,154 Q90,164 73,154 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M79,118 Q90,127 101,118 L102,130 Q90,136 78,130 Z"
            className="pcard-fill-skin-light-shade"
          />
          <path
            d="M61,72 C61,46 119,46 119,72 C119,102 106,123 90,124 C74,123 61,102 61,72 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M60,74 C62,44 108,42 120,68 C106,52 78,56 66,86 C62,96 61,108 63,118 C57,104 58,88 60,74 Z"
            className="pcard-fill-hair-black"
          />
          <path d="M71,73 Q78,69 85,72" className="pcard-stroke-brow-dark" />
          <path d="M95,72 Q102,69 109,73" className="pcard-stroke-brow-dark" />
          <ellipse
            cx="78"
            cy="79"
            rx="5.2"
            ry="3"
            className="pcard-fill-shirt-white"
          />
          <circle cx="78.5" cy="79" r="2.5" className="pcard-fill-eye" />
          <circle
            cx="79.3"
            cy="78.2"
            r="0.8"
            className="pcard-fill-shirt-white"
          />
          <ellipse
            cx="102"
            cy="79"
            rx="5.2"
            ry="3"
            className="pcard-fill-shirt-white"
          />
          <circle cx="102.5" cy="79" r="2.5" className="pcard-fill-eye" />
          <circle
            cx="103.3"
            cy="78.2"
            r="0.8"
            className="pcard-fill-shirt-white"
          />
          <path
            d="M90,79 L88,93 Q90,95 93,93"
            className="pcard-stroke-nose-light"
          />
          <path
            d="M81,104 Q86,101 90,103 Q94,101 99,104 Q90,111 81,104 Z"
            className="pcard-fill-scarlett"
          />
          <path d="M82,104 Q90,106 98,104" className="pcard-stroke-lip-line" />
        </g>
      )}

      {/* ENTRENADOR MOSTAZA */}
      {charId === 'mustard' && (
        <g>
          <path
            d="M16,210 L28,152 L152,152 L164,210 Z"
            className="pcard-fill-mustard"
          />
          <path
            d="M66,152 L90,186 L114,152 Z"
            className="pcard-fill-shirt-white"
          />
          <rect
            x="74"
            y="118"
            width="32"
            height="38"
            rx="8"
            className="pcard-fill-skin-tan"
          />
          <path
            d="M76,120 Q90,130 104,120 L104,132 Q90,138 76,132 Z"
            className="pcard-fill-skin-tan-shade"
          />
          <path
            d="M58,68 C58,42 122,42 122,68 L120,98 C120,114 104,125 90,126 C76,125 60,114 60,98 Z"
            className="pcard-fill-skin-tan"
          />
          <path
            d="M57,68 C56,38 124,38 123,68 C116,52 64,52 57,68 Z"
            className="pcard-fill-hair-dark"
          />
          <path d="M69,73 L84,74" className="pcard-stroke-brow-thick" />
          <path d="M96,74 L111,73" className="pcard-stroke-brow-thick" />
          <ellipse
            cx="77"
            cy="80"
            rx="5"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="77" cy="80" r="2.4" className="pcard-fill-eye" />
          <ellipse
            cx="103"
            cy="80"
            rx="5"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="103" cy="80" r="2.4" className="pcard-fill-eye" />
          <path
            d="M90,79 L88,95 Q90,97 94,95"
            className="pcard-stroke-nose-tan"
          />
          <path d="M80,106 Q90,112 100,106" className="pcard-stroke-mouth-dark" />
        </g>
      )}

      {/* SRA. BLANCO */}
      {charId === 'white' && (
        <g>
          <path
            d="M46,72 C42,26 138,26 134,76 C136,114 128,150 120,168 L58,168 C50,148 44,110 46,72 Z"
            className="pcard-fill-hair-blonde"
          />
          <path
            d="M26,210 C34,156 60,148 90,148 C120,148 146,156 154,210 Z"
            className="pcard-fill-shirt-white"
          />
          <path
            d="M78,118 L102,118 L105,152 L75,152 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M62,72 C62,46 118,46 118,72 C118,101 105,122 90,123 C75,122 62,101 62,72 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M61,72 C64,44 114,44 119,72 C106,54 74,54 61,72 Z"
            className="pcard-fill-hair-blonde-shade"
          />
          <path d="M71,74 Q78,71 85,74" className="pcard-stroke-brow-blonde" />
          <path d="M95,74 Q102,71 109,74" className="pcard-stroke-brow-blonde" />
          <ellipse
            cx="78"
            cy="80"
            rx="5"
            ry="2.9"
            className="pcard-fill-shirt-white"
          />
          <circle cx="78" cy="80" r="2.4" className="pcard-fill-eye" />
          <ellipse
            cx="102"
            cy="80"
            rx="5"
            ry="2.9"
            className="pcard-fill-shirt-white"
          />
          <circle cx="102" cy="80" r="2.4" className="pcard-fill-eye" />
          <path
            d="M90,80 L88,93 Q90,95 93,93"
            className="pcard-stroke-nose-light"
          />
          <path
            d="M82,105 Q90,102 98,105 Q90,110 82,105 Z"
            className="pcard-fill-lip-rose"
          />
        </g>
      )}

      {/* SR. VERDI */}
      {charId === 'green' && (
        <g>
          <path
            d="M16,210 L28,150 L152,150 L164,210 Z"
            className="pcard-fill-suit-dark"
          />
          <path
            d="M70,150 L90,192 L110,150 Z"
            className="pcard-fill-shirt-white"
          />
          <path
            d="M86,154 L94,154 L92,192 L88,192 Z"
            className="pcard-fill-green"
          />
          <rect
            x="75"
            y="116"
            width="30"
            height="36"
            rx="8"
            className="pcard-fill-skin-deep"
          />
          <path
            d="M60,68 C60,42 120,42 120,68 C120,98 106,121 90,122 C74,121 60,98 60,68 Z"
            className="pcard-fill-skin-deep"
          />
          <path
            d="M60,64 C64,42 116,42 120,64 C108,52 72,52 60,64 Z"
            className="pcard-fill-hair-black"
          />
          <path d="M70,72 Q78,69 85,72" className="pcard-stroke-brow-dark" />
          <path d="M95,72 Q102,69 110,72" className="pcard-stroke-brow-dark" />
          <ellipse
            cx="78"
            cy="79"
            rx="5"
            ry="2.9"
            className="pcard-fill-shirt-white"
          />
          <circle cx="78" cy="79" r="2.4" className="pcard-fill-eye" />
          <ellipse
            cx="102"
            cy="79"
            rx="5"
            ry="2.9"
            className="pcard-fill-shirt-white"
          />
          <circle cx="102" cy="79" r="2.4" className="pcard-fill-eye" />
          <path
            d="M90,79 L88,94 Q90,96 94,94"
            className="pcard-stroke-nose-deep"
          />
          <path d="M81,105 Q91,111 101,103" className="pcard-stroke-mouth-dark" />
        </g>
      )}

      {/* SRA. AZULINO */}
      {charId === 'peacock' && (
        <g>
          <circle cx="90" cy="44" r="22" className="pcard-fill-hair-blonde-shade" />
          <path
            d="M24,210 C32,156 58,146 90,146 C122,146 148,156 156,210 Z"
            className="pcard-fill-peacock"
          />
          <path
            d="M78,118 L102,118 L105,152 L75,152 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M62,72 C62,46 118,46 118,72 C118,101 105,122 90,123 C75,122 62,101 62,72 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M60,72 C62,42 118,42 120,72 C106,52 74,52 60,72 Z"
            className="pcard-fill-hair-blonde"
          />
          <path d="M71,72 Q78,68 85,72" className="pcard-stroke-brow-blonde" />
          <path d="M95,72 Q102,68 109,72" className="pcard-stroke-brow-blonde" />
          <ellipse
            cx="78"
            cy="79"
            rx="5"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="78" cy="79" r="2.4" className="pcard-fill-eye" />
          <ellipse
            cx="102"
            cy="79"
            rx="5"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="102" cy="79" r="2.4" className="pcard-fill-eye" />
          <path
            d="M90,79 L88,93 Q90,95 93,93"
            className="pcard-stroke-nose-light"
          />
          <path
            d="M82,105 Q90,102 98,105 Q90,110 82,105 Z"
            className="pcard-fill-lip-rose"
          />
        </g>
      )}

      {/* PROFESOR MORADILLO */}
      {charId === 'plum' && (
        <g>
          <path
            d="M18,210 L28,152 L152,152 L162,210 Z"
            className="pcard-fill-plum"
          />
          <path
            d="M72,152 L90,184 L108,152 Z"
            className="pcard-fill-shirt-white"
          />
          <rect
            x="76"
            y="118"
            width="28"
            height="36"
            rx="8"
            className="pcard-fill-skin-warm"
          />
          <path
            d="M61,72 C61,45 119,45 119,72 C119,101 106,122 90,123 C74,122 61,101 61,72 Z"
            className="pcard-fill-skin-warm"
          />
          <path
            d="M58,76 C56,38 124,38 122,76 C112,56 84,56 66,74 Z"
            className="pcard-fill-hair-dark"
          />
          <ellipse
            cx="77"
            cy="81"
            rx="4.8"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="77" cy="81" r="2.3" className="pcard-fill-eye" />
          <ellipse
            cx="103"
            cy="81"
            rx="4.8"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="103" cy="81" r="2.3" className="pcard-fill-eye" />
          <rect
            x="66"
            y="74"
            width="21"
            height="14"
            rx="2.5"
            className="pcard-stroke-glasses"
          />
          <rect
            x="93"
            y="74"
            width="21"
            height="14"
            rx="2.5"
            className="pcard-stroke-glasses"
          />
          <line x1="87" y1="80" x2="93" y2="80" className="pcard-stroke-glasses" />
          <path
            d="M90,81 L88,94 Q90,96 93,94"
            className="pcard-stroke-nose-warm"
          />
          <path d="M82,106 Q91,110 99,104" className="pcard-stroke-mouth-dark" />
        </g>
      )}

      {/* LADY ROSA */}
      {charId === 'rose' && (
        <g>
          <path
            d="M44,70 C40,24 140,24 136,76 C138,118 130,156 120,176 L58,176 C48,154 42,114 44,70 Z"
            className="pcard-fill-hair-auburn"
          />
          <path
            d="M24,210 C32,156 60,148 90,148 C120,148 148,156 156,210 Z"
            className="pcard-fill-rose"
          />
          <path
            d="M78,118 L102,118 L105,152 L75,152 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M62,72 C62,46 118,46 118,72 C118,101 105,122 90,123 C75,122 62,101 62,72 Z"
            className="pcard-fill-skin-light"
          />
          <path
            d="M61,72 C64,44 114,44 119,72 C104,52 74,54 61,72 Z"
            className="pcard-fill-hair-auburn-hi"
          />
          <path d="M71,73 Q78,70 85,73" className="pcard-stroke-brow-auburn" />
          <path d="M95,73 Q102,70 109,73" className="pcard-stroke-brow-auburn" />
          <ellipse
            cx="78"
            cy="80"
            rx="5"
            ry="3"
            className="pcard-fill-shirt-white"
          />
          <circle cx="78" cy="80" r="2.5" className="pcard-fill-eye" />
          <ellipse
            cx="102"
            cy="80"
            rx="5"
            ry="3"
            className="pcard-fill-shirt-white"
          />
          <circle cx="102" cy="80" r="2.5" className="pcard-fill-eye" />
          <path
            d="M90,80 L88,93 Q90,95 93,93"
            className="pcard-stroke-nose-light"
          />
          <path
            d="M82,105 Q90,102 98,105 Q90,111 82,105 Z"
            className="pcard-fill-lip-rose"
          />
        </g>
      )}

      {/* M. BRUNETTE */}
      {charId === 'brunette' && (
        <g>
          <path
            d="M18,210 L28,150 L152,150 L162,210 Z"
            className="pcard-fill-brunette"
          />
          <path
            d="M72,150 L90,186 L108,150 Z"
            className="pcard-fill-shirt-white"
          />
          <rect
            x="75"
            y="118"
            width="30"
            height="36"
            rx="8"
            className="pcard-fill-skin-warm"
          />
          <path
            d="M60,70 C60,44 120,44 120,70 C120,100 106,122 90,123 C74,122 60,100 60,70 Z"
            className="pcard-fill-skin-warm"
          />
          <path
            d="M59,68 C60,40 120,40 121,68 C110,50 70,50 59,68 Z"
            className="pcard-fill-hair-dark"
          />
          <path
            d="M62,92 Q66,122 90,124 Q114,122 118,92 Q112,110 90,112 Q68,110 62,92 Z"
            className="pcard-fill-hair-dark"
          />
          <path d="M70,73 L85,74" className="pcard-stroke-brow-dark" />
          <path d="M95,74 L110,73" className="pcard-stroke-brow-dark" />
          <ellipse
            cx="78"
            cy="80"
            rx="5"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="78" cy="80" r="2.4" className="pcard-fill-eye" />
          <ellipse
            cx="102"
            cy="80"
            rx="5"
            ry="2.8"
            className="pcard-fill-shirt-white"
          />
          <circle cx="102" cy="80" r="2.4" className="pcard-fill-eye" />
          <path
            d="M90,80 L88,94 Q90,96 93,94"
            className="pcard-stroke-nose-warm"
          />
          <path d="M83,105 Q90,108 97,105" className="pcard-stroke-mouth-dark" />
        </g>
      )}
    </svg>
  );
}

function SuspectPortrait({ char }: { char: CharacterInfo }) {
  const [pngFailed, setPngFailed] = useState(false);

  if (!pngFailed) {
    return (
      <img
        src={`/characters/${char.id}.png`}
        alt={char.name}
        className="pcard-portrait-img"
        onError={() => setPngFailed(true)}
      />
    );
  }

  return <DetailedStudioPortrait charId={char.id} />;
}

export function SuspectCard({
  character,
  isMine,
  ownerName,
  isFlipped,
  isReadyLocked = false,
  hideSelectButton = false,
  hideSelectionGlow = false,
  onSelect,
  onToggleFlip,
  onOpenBio
}: SuspectCardProps) {
  const isTakenByOther = Boolean(ownerName) && !isMine;
  const isChooseDisabled = isTakenByOther || isReadyLocked;

  return (
    <article
      className={[
        'pcard-slot',
        isMine && !hideSelectionGlow ? 'pcard-slot--selected' : '',
        hideSelectionGlow ? 'pcard-slot--no-glow' : '',
        isTakenByOther ? 'pcard-slot--taken' : ''
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onToggleFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggleFlip();
          }
        }}
        className={`pcard-flipper ${isFlipped ? 'pcard-flipper--flipped' : ''}`}
        aria-label={
          isFlipped
            ? `Voltear al frente carta de ${character.name}`
            : `Voltear carta de ${character.name} para ver su poder`
        }
      >
        {/* CARA FRONTAL */}
        <div
          className={`pcard-face pcard-face--front pcard-theme--${character.id}`}
        >
          <div className="pcard-front-artwork">
            <span className="pcard-block pcard-block--a" />
            <span className="pcard-block pcard-block--b" />
            <span className="pcard-block pcard-block--c" />

            <div className="pcard-quote-slip">
              <p className="pcard-quote-text">{character.quote}</p>
              <span className="pcard-quote-name">{character.shortName}</span>
              <span className="pcard-quote-trait">{character.trait}</span>
            </div>
          </div>

          <div className="pcard-portrait-wedge pcard-portrait-wedge--right">
            <SuspectPortrait char={character} />
          </div>
        </div>

        {/* CARA TRASERA */}
        <div
          className={`pcard-face pcard-face--back pcard-theme--${character.id}`}
        >
          <div className="pcard-portrait-wedge pcard-portrait-wedge--left">
            <SuspectPortrait char={character} />
          </div>

          <div className="pcard-back-notes">
            <div className="pcard-power-slip">
              <p className="pcard-power-text">{character.powerDescription}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Acciones inferiores: Elegir + Ver Biografía (o solo Ver Biografía) */}
      <div
        className={`pcard-bottom-actions ${hideSelectButton ? 'pcard-bottom-actions--single' : ''}`}
      >
        {!hideSelectButton && (
          <button
            type="button"
            disabled={isChooseDisabled}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={`pcard-choose-btn ${isMine ? 'pcard-choose-btn--mine' : ''}`}
          >
            {isTakenByOther ? <Lock size={13} /> : <Check size={13} />}
            <span>
              {isMine ? 'Elegido' : ownerName ? `De ${ownerName}` : 'Elegir'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenBio();
          }}
          className="pcard-bio-btn"
          aria-label={`Ver biografía de ${character.name}`}
        >
          <BookOpen size={13} />
          <span>Ver Biografía</span>
        </button>
      </div>
    </article>
  );
}