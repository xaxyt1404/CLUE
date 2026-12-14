import { useMemo } from 'react';
import { X, QrCode } from 'lucide-react';
import { generateQrMatrix } from '../utils/qrSvg';

interface QrInviteModalProps {
  isOpen: boolean;
  roomCode: string;
  onClose: () => void;
}

export function QrInviteModal({ isOpen, roomCode, onClose }: QrInviteModalProps) {
  const normalizedCode = roomCode.toUpperCase();

  const joinUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return `${origin}/?join=${normalizedCode}`;
  }, [normalizedCode]);

  const matrix = useMemo(() => generateQrMatrix(joinUrl), [joinUrl]);

  if (!isOpen) return null;

  const size = matrix.length;
  const quietZone = 2;
  const viewBoxSize = size + quietZone * 2;

  return (
    <div className="qr-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="qr-modal" onClick={(e) => e.stopPropagation()}>
        <div className="qr-header">
          <div className="qr-title-wrap">
            <QrCode size={18} className="lobby-panel-icon" />
            <h2 className="qr-title">Invitar por QR</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="qr-close-btn"
            aria-label="Cerrar código QR"
          >
            <X size={18} />
          </button>
        </div>

        <p className="qr-subtitle">
          Escanea con la cámara de otro dispositivo para entrar directo a la sala.
        </p>

        <div className="qr-frame">
          <svg
            viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
            className="qr-svg"
            shapeRendering="crispEdges"
            aria-label={`Código QR para unirse a la sala ${normalizedCode}`}
          >
            <rect width={viewBoxSize} height={viewBoxSize} className="qr-svg-bg" />
            {matrix.map((row, rIdx) =>
              row.map((dark, cIdx) =>
                dark ? (
                  <rect
                    key={`${rIdx}-${cIdx}`}
                    x={cIdx + quietZone}
                    y={rIdx + quietZone}
                    width={1}
                    height={1}
                    className="qr-svg-fg"
                  />
                ) : null
              )
            )}
          </svg>
        </div>

        <div className="qr-code-pill">
          <span className="qr-code-label">Código de sala</span>
          <span className="qr-code-value">{normalizedCode}</span>
        </div>
      </div>
    </div>
  );
}