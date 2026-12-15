import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, LogIn, HelpCircle, Download, User, Search } from 'lucide-react';
import { usePlayerIdentity } from '../hooks/usePlayerIdentity';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { RulesModal } from '../components/RulesModal';
import '../styles/LandingPage.css';

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export function LandingPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const prefilledCode = (searchParams.get('join') ?? '').toUpperCase().slice(0, 6);

  const { identity, saveName } = usePlayerIdentity();
  const { canInstall, promptInstall } = usePwaInstall();

  const [nameInput, setNameInput] = useState(identity?.name ?? '');
  const [joinMode, setJoinMode] = useState(Boolean(prefilledCode));
  const [roomCodeInput, setRoomCodeInput] = useState(prefilledCode);
  const [errorMsg, setErrorMsg] = useState('');
  const [rulesOpen, setRulesOpen] = useState(false);

  const validateName = (): boolean => {
    const clean = nameInput.trim();
    if (clean.length < 2) {
      setErrorMsg('Escribe un nombre o apodo de al menos 2 caracteres.');
      return false;
    }
    saveName(clean);
    setErrorMsg('');
    return true;
  };

  const handleCreateRoom = () => {
    if (!validateName()) return;
    const code = generateRoomCode();
    navigate(`/lobby/${code}?host=true`);
  };

  const handleJoinRoom = (e: FormEvent) => {
    e.preventDefault();
    if (!validateName()) return;
    const cleanCode = roomCodeInput.trim().toUpperCase();
    if (cleanCode.length < 4) {
      setErrorMsg('Ingresa un código de sala válido.');
      return;
    }
    navigate(`/lobby/${cleanCode}`);
  };

  return (
    <div className="landing-page">
      <div className="landing-bg-glow" />

      {/* Header */}
      <header className="landing-header">
        <div className="landing-brand">
          <div className="landing-brand-icon">
            <Search size={18} />
          </div>
          <span className="landing-brand-title">
            CLUE <span className="landing-brand-accent">INTRIGA</span>
          </span>
        </div>

        <div className="landing-header-actions">
          {canInstall && (
            <button
              type="button"
              onClick={promptInstall}
              className="landing-nav-btn landing-nav-btn--install"
            >
              <Download size={15} />
              <span>Instalar App</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="landing-nav-btn"
          >
            <HelpCircle size={15} className="landing-nav-btn-icon" />
            <span>Reglas</span>
          </button>
        </div>
      </header>

      {/* Cuerpo Principal */}
      <main className="landing-main">
        <div className="landing-hero">
          <span className="landing-badge">Hasta 8 Sospechosos • Tiempo Real</span>
          <h1 className="landing-title">Descubre el misterio antes que nadie</h1>
          <p className="landing-subtitle">
            Deducción clásica, cartas de intriga y rumores en sala privada. Sin registro previo.
          </p>
        </div>

        {/* Tarjeta de Entrada */}
        <div className="landing-card">
          <label htmlFor="player-name" className="landing-label">
            Tu nombre de jugador
          </label>
          <div className="landing-input-wrapper">
            <User size={16} className="landing-input-icon" />
            <input
              id="player-name"
              type="text"
              maxLength={20}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Ej. Inspector Gómez"
              className="landing-input"
            />
          </div>

          {errorMsg && <p className="landing-error">{errorMsg}</p>}

          <div className="landing-actions">
            <button type="button" onClick={handleCreateRoom} className="landing-btn-primary">
              <Plus size={18} />
              <span>Crear Nueva Partida</span>
            </button>

            {!joinMode ? (
              <button
                type="button"
                onClick={() => {
                  setJoinMode(true);
                  setErrorMsg('');
                }}
                className="landing-btn-secondary"
              >
                <LogIn size={18} />
                <span>Unirse con Código</span>
              </button>
            ) : (
              <form onSubmit={handleJoinRoom} className="landing-join-form">
                <input
                  type="text"
                  maxLength={6}
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="CÓDIGO"
                  autoFocus
                  className="landing-code-input"
                />
                <button type="submit" className="landing-join-submit">
                  Unirse
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="landing-footer">
        Mazo de 26 Cartas de Intriga • 3 Tableros Interactivos
      </footer>

      <RulesModal isOpen={rulesOpen} onClose={() => setRulesOpen(false)} />
    </div>
  );
}