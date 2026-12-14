import { useState, useEffect, useRef, type PointerEvent, type WheelEvent } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Image as ImageIcon, Check } from 'lucide-react';
import { MAP_OPTIONS } from '../types/game';

interface MapPreviewModalProps {
  initialMapId: string | null;
  votedMapId: string | null;
  canVote: boolean;
  onVoteMap: (mapId: string) => void;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.35;

export function MapPreviewModal({
  initialMapId,
  votedMapId,
  canVote,
  onVoteMap,
  onClose
}: MapPreviewModalProps) {
  const [activeId, setActiveId] = useState<string>('tudor');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [imageMissing, setImageMissing] = useState(false);

  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (initialMapId) {
      setActiveId(initialMapId);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setImageMissing(false);
    }
  }, [initialMapId]);

  if (!initialMapId) return null;

  const activeMap = MAP_OPTIONS.find((m) => m.id === activeId) ?? MAP_OPTIONS[0];
  const isVoted = votedMapId === activeMap.id;
  const imageSrc = `/maps/${activeMap.id}.png`;

  const handleSelectTab = (id: string) => {
    setActiveId(id);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setImageMissing(false);
  };

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (clamped === 1) {
      setOffset({ x: 0, y: 0 });
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
    applyZoom(zoom + delta);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    setOffset({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  return (
    <div className="mprev-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="mprev-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="mprev-header">
          <div>
            <span className="mprev-kicker">Vista Previa del Escenario</span>
            <h2 className="mprev-title">{activeMap.name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mprev-close-btn"
            aria-label="Cerrar vista previa del mapa"
          >
            <X size={18} />
          </button>
        </div>

        {/* Pestañas entre los 3 escenarios */}
        <div className="mprev-tabs" role="tablist">
          {MAP_OPTIONS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={activeId === item.id}
              onClick={() => handleSelectTab(item.id)}
              className={`mprev-tab ${activeId === item.id ? 'mprev-tab--active' : ''}`}
            >
              {item.name}
            </button>
          ))}
        </div>

        {/* Visor de imagen con Zoom y Pan */}
        <div
          className={`mprev-viewer ${zoom > 1 ? 'mprev-viewer--zoomed' : ''} ${isDragging ? 'mprev-viewer--dragging' : ''
            }`}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {!imageMissing ? (
            <img
              src={imageSrc}
              alt={`Mapa de ${activeMap.name}`}
              draggable={false}
              onError={() => setImageMissing(true)}
              className="mprev-img"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`
              }}
            />
          ) : (
            <div className="mprev-placeholder">
              <ImageIcon size={32} className="mprev-placeholder-icon" />
              <p className="mprev-placeholder-title">Imagen del mapa pendiente</p>
              <p className="mprev-placeholder-hint">
                Guarda el diseño en <code>client/public{imageSrc}</code> para visualizarlo aquí.
              </p>
            </div>
          )}

          {/* Controles flotantes de Zoom */}
          <div className="mprev-zoom-bar" onPointerDown={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => applyZoom(zoom - ZOOM_STEP)}
              disabled={zoom <= MIN_ZOOM}
              className="mprev-zoom-btn"
              aria-label="Alejar mapa"
              title="Alejar"
            >
              <ZoomOut size={15} />
            </button>
            <span className="mprev-zoom-level">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => applyZoom(zoom + ZOOM_STEP)}
              disabled={zoom >= MAX_ZOOM}
              className="mprev-zoom-btn"
              aria-label="Acercar mapa"
              title="Acercar"
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              onClick={() => applyZoom(1)}
              disabled={zoom === 1 && offset.x === 0 && offset.y === 0}
              className="mprev-zoom-btn"
              aria-label="Restablecer zoom"
              title="Restablecer vista"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* Botón de Votar Escenario */}
        <div className="mprev-footer">
          <p className="mprev-desc">{activeMap.subtitle}</p>
          <button
            type="button"
            disabled={!canVote || isVoted}
            onClick={() => {
              onVoteMap(activeMap.id);
              onClose();
            }}
            className={`mprev-vote-btn ${isVoted ? 'mprev-vote-btn--voted' : ''}`}
          >
            <Check size={15} />
            <span>{isVoted ? 'Escenario Votado' : `Votar ${activeMap.name}`}</span>
          </button>
        </div>
      </div>
    </div>
  );
}