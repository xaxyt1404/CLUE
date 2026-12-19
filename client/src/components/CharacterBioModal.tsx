import { useEffect, useState } from 'react';
import { X, Check, Lock } from 'lucide-react';
import type { CharacterInfo } from '../types/game';
import '../styles/CharacterBioModal.css';

interface CharacterBioModalProps {
  character: CharacterInfo | null;
  ownerName: string | null;
  isMine: boolean;
  hideBadge?: boolean;
  onClose: () => void;
  onSelectCharacter?: (charId: string) => void;
}

const FULL_BODY_EXTENSIONS = ['jpeg', 'jpg', 'png', 'webp'];

function FullBodyPortrait({ character }: { character: CharacterInfo }) {
  const [extIndex, setExtIndex] = useState(0);

  useEffect(() => {
    setExtIndex(0);
  }, [character.id]);

  if (extIndex >= FULL_BODY_EXTENSIONS.length) {
    return null;
  }

  return (
    <div className="bio-modal-portrait-frame">
      <img
        src={`/characters/full/${character.id}.${FULL_BODY_EXTENSIONS[extIndex]}`}
        alt={`Retrato de cuerpo completo de ${character.name}`}
        className="bio-modal-portrait-img"
        onError={() => setExtIndex((prev) => prev + 1)}
      />
    </div>
  );
}

export function CharacterBioModal({
  character,
  ownerName,
  isMine,
  hideBadge = false,
  onClose,
  onSelectCharacter
}: CharacterBioModalProps) {
  useEffect(() => {
    if (!character) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [character, onClose]);

  if (!character) return null;

  const isTakenByOther = Boolean(ownerName) && !isMine;
  const statusText = isMine
    ? 'ELEGIDO POR TI'
    : ownerName
      ? `ELEGIDO POR ${ownerName.toUpperCase()}`
      : 'DISPONIBLE';

  return (
    <div
      className="bio-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bio-modal-title"
      onClick={onClose}
    >
      <div
        className="bio-modal-card"
        onClick={(e) => e.stopPropagation()}
      >
        <FullBodyPortrait character={character} />

        <div className="bio-modal-content">
          <div className="bio-modal-header">
            <div className="bio-modal-title-group">
              <h3
                id="bio-modal-title"
                className={`bio-modal-name char-text--${character.id}`}
              >
                {character.name}
              </h3>
              <p className="bio-modal-role">{character.role}</p>
            </div>

            <div className="bio-modal-header-right">
              {!hideBadge && (
                <span
                  className={[
                    'bio-modal-badge',
                    isMine ? 'bio-modal-badge--mine' : '',
                    isTakenByOther ? 'bio-modal-badge--taken' : ''
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {statusText}
                </span>
              )}

              <button
                type="button"
                className="bio-modal-close"
                onClick={onClose}
                aria-label="Cerrar biografía"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <p className="bio-modal-bio">{character.bio}</p>

          {onSelectCharacter && (
            <div className="bio-modal-actions">
              <button
                type="button"
                disabled={isTakenByOther || isMine}
                onClick={() => {
                  onSelectCharacter(character.id);
                  onClose();
                }}
                className={[
                  'bio-modal-btn',
                  isMine
                    ? 'bio-modal-btn--selected'
                    : isTakenByOther
                      ? 'bio-modal-btn--disabled'
                      : 'bio-modal-btn--primary'
                ].join(' ')}
              >
                {isMine ? (
                  <>
                    <Check size={15} />
                    <span>Personaje Elegido</span>
                  </>
                ) : isTakenByOther ? (
                  <>
                    <Lock size={14} />
                    <span>Ocupado por {ownerName}</span>
                  </>
                ) : (
                  <>
                    <Check size={15} />
                    <span>Elegir Personaje</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}