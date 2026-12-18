import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import { RumorCard } from './RumorCard';
import {
  SUSPECT_CARDS,
  WEAPON_CARDS,
  type RumorCardData
} from '../types/rumorCards';
import '../styles/RumorInquiryModal.css';

export type InquiryMode = 'rumor' | 'accusation';
type PickerSlot = 'suspect' | 'weapon' | null;

interface RumorInquiryModalProps {
  isOpen: boolean;
  mode?: InquiryMode;
  roomCard: RumorCardData | null;
  availableRooms?: RumorCardData[];
  initialSuspectId?: string | null;
  initialWeaponId?: string | null;
  submitLabel?: string;
  onClose?: () => void;
  onConfirm: (selection: {
    roomCard: RumorCardData;
    suspectCard: RumorCardData;
    weaponCard: RumorCardData;
  }) => void;
}

export function RumorInquiryModal({
  isOpen,
  mode = 'rumor',
  roomCard,
  availableRooms = [],
  initialSuspectId = null,
  initialWeaponId = null,
  submitLabel,
  onClose,
  onConfirm
}: RumorInquiryModalProps) {
  const [selectedRoom, setSelectedRoom] = useState<RumorCardData | null>(roomCard);
  const [selectedSuspect, setSelectedSuspect] = useState<RumorCardData | null>(null);
  const [selectedWeapon, setSelectedWeapon] = useState<RumorCardData | null>(null);
  const [activePicker, setActivePicker] = useState<PickerSlot>(null);

  useEffect(() => {
    if (!isOpen) {
      setActivePicker(null);
      return;
    }

    setSelectedRoom(roomCard ?? availableRooms[0] ?? null);
    setSelectedSuspect(
      initialSuspectId
        ? SUSPECT_CARDS.find((c) => c.id === initialSuspectId) ?? null
        : null
    );
    setSelectedWeapon(
      initialWeaponId
        ? WEAPON_CARDS.find((c) => c.id === initialWeaponId) ?? null
        : null
    );
    setActivePicker(null);
  }, [isOpen, roomCard, availableRooms, initialSuspectId, initialWeaponId]);

  if (!isOpen || !selectedRoom) return null;

  const isComplete = Boolean(selectedSuspect && selectedWeapon && selectedRoom);
  const modalTitle =
    mode === 'accusation' ? 'Acusación Final' : 'Formular Rumor';
  const modalSubtitle =
    mode === 'accusation'
      ? 'Elige sospechoso y arma para contrastar con el sobre confidencial.'
      : `Toca cada espacio para elegir una carta.`;
  const buttonText =
    submitLabel ??
    (mode === 'accusation' ? 'Abrir Sobre Confidencial' : 'Terminado');

  const handlePickCard = (card: RumorCardData) => {
    if (activePicker === 'suspect') {
      setSelectedSuspect(card);
    } else if (activePicker === 'weapon') {
      setSelectedWeapon(card);
    }
    setActivePicker(null);
  };

  const handleFinish = () => {
    if (!selectedSuspect || !selectedWeapon || !selectedRoom) return;
    onConfirm({
      roomCard: selectedRoom,
      suspectCard: selectedSuspect,
      weaponCard: selectedWeapon
    });
  };

  return (
    <div className="rinq-backdrop" role="dialog" aria-modal="true" aria-label={modalTitle}>
      <div className="rinq-panel">
        <header className="rinq-header">
          <div>
            <h2 className="rinq-title">{modalTitle}</h2>
            <p className="rinq-subtitle">{modalSubtitle}</p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rinq-close-btn"
              aria-label="Cerrar modal"
            >
              <X size={18} />
            </button>
          )}
        </header>

        {mode === 'accusation' && availableRooms.length > 0 && (
          <div className="rinq-room-selector">
            <span className="rinq-room-selector-label">Escena del crimen:</span>
            <div className="rinq-room-pills">
              {availableRooms.map((room) => {
                const active = room.id === selectedRoom.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoom(room)}
                    className={`rinq-room-pill ${active ? 'rinq-room-pill--active' : ''}`}
                  >
                    {room.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="rinq-slots-row">
          {/* 1. Habitación fija */}
          <div className="rinq-slot-col">
            <span className="rinq-slot-caption">Habitación</span>
            <div className="rinq-card-frame rinq-card-frame--fixed">
              <RumorCard variant="front" card={selectedRoom} />
            </div>
          </div>

          {/* 2. Contorno Sospechoso ("¿Quién fue?") */}
          <div className="rinq-slot-col">
            <span className="rinq-slot-caption">Sospechoso</span>
            {selectedSuspect ? (
              <button
                type="button"
                onClick={() => setActivePicker('suspect')}
                className="rinq-card-frame rinq-card-frame--picked"
                aria-label={`Cambiar sospechoso: ${selectedSuspect.name}`}
              >
                <RumorCard
                  variant="front"
                  card={selectedSuspect}
                  selected
                />
              </button>
            ) : (
              <div className="rinq-card-frame">
                <button
                  type="button"
                  onClick={() => setActivePicker('suspect')}
                  className="rinq-outline-slot"
                  aria-label="Elegir sospechoso: ¿Quién fue?"
                >
                  <span className="rinq-outline-question">¿Quién fue?</span>
                </button>
              </div>
            )}
          </div>

          {/* 3. Contorno Arma ("¿Con qué lo hizo?") */}
          <div className="rinq-slot-col">
            <span className="rinq-slot-caption">Arma</span>
            {selectedWeapon ? (
              <button
                type="button"
                onClick={() => setActivePicker('weapon')}
                className="rinq-card-frame rinq-card-frame--picked"
                aria-label={`Cambiar arma: ${selectedWeapon.name}`}
              >
                <RumorCard
                  variant="front"
                  card={selectedWeapon}
                  selected
                />
              </button>
            ) : (
              <div className="rinq-card-frame">
                <button
                  type="button"
                  onClick={() => setActivePicker('weapon')}
                  className="rinq-outline-slot"
                  aria-label="Elegir arma: ¿Con qué lo hizo?"
                >
                  <span className="rinq-outline-question">¿Con qué lo hizo?</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <footer className="rinq-footer">
          <button
            type="button"
            disabled={!isComplete}
            onClick={handleFinish}
            className="rinq-submit-btn"
          >
            <Check size={17} />
            <span>{buttonText}</span>
          </button>
        </footer>
      </div>

      {/* Submodal para elegir Sospechoso o Arma */}
      {activePicker && (
        <div
          className="rinq-picker-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={
            activePicker === 'suspect'
              ? 'Seleccionar sospechoso'
              : 'Seleccionar arma'
          }
        >
          <div className="rinq-picker-panel">
            <div className="rinq-picker-header">
              <h3 className="rinq-picker-title">
                {activePicker === 'suspect' ? '¿Quién fue?' : '¿Con qué lo hizo?'}
              </h3>
              <button
                type="button"
                onClick={() => setActivePicker(null)}
                className="rinq-close-btn"
                aria-label="Volver a la selección"
              >
                <X size={18} />
              </button>
            </div>

            <div className="rinq-picker-grid">
              {(activePicker === 'suspect' ? SUSPECT_CARDS : WEAPON_CARDS).map(
                (card) => {
                  const isCurrent =
                    activePicker === 'suspect'
                      ? selectedSuspect?.id === card.id
                      : selectedWeapon?.id === card.id;

                  return (
                    <RumorCard
                      key={`${card.category}-${card.id}`}
                      variant="front"
                      card={card}
                      size="sm"
                      selected={isCurrent}
                      onClick={() => handlePickCard(card)}
                    />
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}