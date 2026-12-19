import { useMemo, useState } from 'react';
import { CHARACTERS, WEAPONS } from '../types/game';
import type { RoomDefinition } from '../types/rumorCards';
import '../styles/DetectiveNotepad.css';

/* Clave de cada anotación -> true si está tachada (descartada) */
export type NotepadMarks = Record<string, boolean>;

export type NotepadRoomInput = RoomDefinition | string;

interface DetectiveNotepadProps {
  /** Habitaciones del mapa elegido (id + nombre o string por compatibilidad) */
  rooms: readonly NotepadRoomInput[];
  /** Si lo pasas, el bloc es controlado (el estado vive en el padre) */
  marks?: NotepadMarks;
  onMarksChange?: (marks: NotepadMarks) => void;
  className?: string;
}

interface NotepadItem {
  key: string;
  label: string;
  dotClass?: string;
}

interface NotepadSection {
  id: string;
  title: string;
  items: NotepadItem[];
}

function normalizeRoom(room: NotepadRoomInput): RoomDefinition {
  if (typeof room === 'string') {
    const slug = room
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return { id: slug || room, name: room };
  }
  return room;
}

function buildSections(rooms: readonly NotepadRoomInput[]): NotepadSection[] {
  const normalizedRooms = rooms.map(normalizeRoom);

  return [
    {
      id: 'suspects',
      title: 'Sospechosos',
      items: CHARACTERS.map((character) => ({
        key: `suspect:${character.id}`,
        label: character.name,
        dotClass: `notepad-dot--${character.id}`
      }))
    },
    {
      id: 'weapons',
      title: 'Armas',
      items: WEAPONS.map((weapon) => ({
        key: `weapon:${weapon}`,
        label: weapon
      }))
    },
    {
      id: 'rooms',
      title: 'Habitaciones',
      items: normalizedRooms.map((room) => ({
        key: `room:${room.id}`,
        label: room.name
      }))
    }
  ];
}

export function DetectiveNotepad({
  rooms,
  marks,
  onMarksChange,
  className = ''
}: DetectiveNotepadProps) {
  const [internalMarks, setInternalMarks] = useState<NotepadMarks>({});
  const [confirmingReset, setConfirmingReset] = useState(false);

  const currentMarks = marks ?? internalMarks;
  const sections = useMemo(() => buildSections(rooms), [rooms]);

  const commit = (next: NotepadMarks) => {
    if (marks === undefined) {
      setInternalMarks(next);
    }
    onMarksChange?.(next);
  };

  const toggle = (key: string) => {
    commit({ ...currentMarks, [key]: !currentMarks[key] });
  };

  const handleReset = () => {
    if (confirmingReset) {
      commit({});
      setConfirmingReset(false);
    } else {
      setConfirmingReset(true);
    }
  };

  return (
    <section
      className={`notepad ${className}`.trim()}
      aria-label="Bloc de notas de deducción"
    >
      <div className="notepad-grid">
        {sections.map((section) => {
          const crossedCount = section.items.filter(
            (item) => currentMarks[item.key]
          ).length;

          return (
            <div key={section.id} className="notepad-section">
              <h3 className="notepad-heading">
                <span>{section.title}</span>
                <span className="notepad-counter">
                  {crossedCount}/{section.items.length}
                </span>
              </h3>

              <ul className="notepad-list">
                {section.items.map((item) => {
                  const crossed = Boolean(currentMarks[item.key]);

                  return (
                    <li key={item.key}>
                      <button
                        type="button"
                        className={`notepad-row ${crossed ? 'notepad-row--crossed' : ''}`.trim()}
                        aria-pressed={crossed}
                        onClick={() => toggle(item.key)}
                      >
                        {item.dotClass && (
                          <span
                            className={`notepad-dot ${item.dotClass}`}
                            aria-hidden="true"
                          />
                        )}
                        <span className="notepad-label">{item.label}</span>
                        {crossed && (
                          <span className="notepad-sr-only">, descartado</span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <footer className="notepad-footer">
        <button
          type="button"
          className={`notepad-reset ${confirmingReset ? 'notepad-reset--confirm' : ''}`.trim()}
          onClick={handleReset}
          onBlur={() => setConfirmingReset(false)}
        >
          {confirmingReset ? 'Toca otra vez para borrar todo' : 'Borrar anotaciones'}
        </button>
      </footer>
    </section>
  );
}