import type { ReactNode } from 'react';
import '../styles/RoomFurniture.css';

interface RoomFurnitureProps {
  theme:
  | 'spa'
  | 'theater'
  | 'lounge'
  | 'observatory'
  | 'patio'
  | 'hall'
  | 'kitchen'
  | 'dining'
  | 'guest'
  | 'pool';
}

/* ------------------------------------------------------------------ */
/* Defs compartidos: texturas de piso, sombras, grano y viñeta         */
/* ------------------------------------------------------------------ */
function Defs() {
  return (
    <defs>
      <filter id="rf-shadow" x="-30%" y="-30%" width="170%" height="170%">
        <feDropShadow dx="1.2" dy="2.2" stdDeviation="1.5" className="rf-drop-shadow" />
      </filter>
      <filter id="rf-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" />
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.9 0" />
      </filter>
      <radialGradient id="rf-vignette" cx="50%" cy="50%" r="75%">
        <stop offset="55%" className="rf-stop-vignette-0" />
        <stop offset="100%" className="rf-stop-vignette-1" />
      </radialGradient>
      <radialGradient id="rf-water" cx="45%" cy="40%" r="70%">
        <stop offset="0%" className="rf-stop-water-0" />
        <stop offset="60%" className="rf-stop-water-1" />
        <stop offset="100%" className="rf-stop-water-2" />
      </radialGradient>
      <linearGradient id="rf-steel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" className="rf-stop-steel-0" />
        <stop offset="100%" className="rf-stop-steel-1" />
      </linearGradient>
      <linearGradient id="rf-glass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" className="rf-stop-glass-0" />
        <stop offset="100%" className="rf-stop-glass-1" />
      </linearGradient>
      <radialGradient id="rf-globe" cx="35%" cy="30%" r="75%">
        <stop offset="0%" className="rf-stop-globe-0" />
        <stop offset="100%" className="rf-stop-globe-1" />
      </radialGradient>

      {/* Losa crema */}
      <pattern id="rf-cream" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" className="rf-pat-cream-bg" />
        <rect x=".5" y=".5" width="11" height="11" className="rf-pat-cream-tile" />
        <path d="M.5 .5H11.5V11.5" className="rf-pat-cream-line" />
      </pattern>
      {/* Mosaico azulado spa */}
      <pattern id="rf-spa" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" className="rf-pat-spa-bg" />
        <rect x=".4" y=".4" width="7.2" height="7.2" className="rf-pat-spa-tile" />
      </pattern>
      {/* Pizarra azul observatorio */}
      <pattern id="rf-slate" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" className="rf-pat-slate-bg" />
        <rect x=".6" y=".6" width="12.8" height="12.8" className="rf-pat-slate-tile" />
      </pattern>
      {/* Terracota cocina */}
      <pattern id="rf-terra" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" className="rf-pat-terra-bg" />
        <rect x=".6" y=".6" width="12.8" height="12.8" className="rf-pat-terra-tile" />
        <rect x=".6" y=".6" width="12.8" height="5" className="rf-pat-terra-sheen" />
      </pattern>
      {/* Ladrillo comedor */}
      <pattern id="rf-brick" width="24" height="12" patternUnits="userSpaceOnUse">
        <rect width="24" height="12" className="rf-pat-brick-bg" />
        <path d="M0 6H24M0 12H24M8 0V6M20 6V12" className="rf-pat-brick-mortar" />
        <rect x="1" y="1" width="6" height="4" className="rf-pat-brick-hi" />
        <rect x="13" y="7" width="6" height="4" className="rf-pat-brick-hi" />
      </pattern>
      {/* Tablones de deck */}
      <pattern id="rf-planks" width="48" height="16" patternUnits="userSpaceOnUse">
        <rect width="48" height="8" className="rf-pat-planks-a" />
        <rect y="8" width="48" height="8" className="rf-pat-planks-b" />
        <path d="M0 8H48M0 16H48M20 0V8M34 8V16" className="rf-pat-planks-seam" />
        <path d="M3 3H15M26 5H40M8 12H22M30 11H44" className="rf-pat-planks-grain" />
      </pattern>
      {/* Parquet dorado */}
      <pattern id="rf-parquet" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" className="rf-pat-parquet-a" />
        <rect x="8" width="8" height="8" className="rf-pat-parquet-b" />
        <rect y="8" width="8" height="8" className="rf-pat-parquet-b" />
        <path
          d="M0 4H8M0 8H8M8 12H16M8 16H16M8 0V8M12 0V8M0 8V16M4 8V16M16 0V8M8 8V16"
          className="rf-pat-parquet-line"
        />
      </pattern>
      {/* Alfombra roja del teatro */}
      <pattern id="rf-carpet" width="5" height="5" patternUnits="userSpaceOnUse">
        <rect width="5" height="5" className="rf-pat-carpet-bg" />
        <circle cx="1.2" cy="1.2" r=".7" className="rf-pat-carpet-dot" />
        <circle cx="3.7" cy="3.7" r=".7" className="rf-pat-carpet-dot" />
      </pattern>
    </defs>
  );
}

/* ------------------------------------------------------------------ */
/* Piezas reutilizables                                                */
/* ------------------------------------------------------------------ */
function Floor({
  pattern,
  w,
  h
}: {
  pattern: 'cream' | 'spa' | 'slate' | 'terra' | 'brick' | 'planks' | 'parquet' | 'carpet';
  w: number;
  h: number;
}) {
  return (
    <>
      <rect width={w} height={h} className={`rf-floor--${pattern}`} />
      <rect width={w} height={h} className="rf-grain" />
      <rect width={w} height={h} className="rf-vignette" />
    </>
  );
}

function Svg({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    <svg
      className="room-svg-layer"
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <Defs />
      {children}
    </svg>
  );
}

function Chair({
  x,
  y,
  r = 0,
  variant = 'cream'
}: {
  x: number;
  y: number;
  r?: number;
  variant?: 'cream' | 'ivory';
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} className="rf-shadow">
      <rect x="-4.5" y="-4.5" width="9" height="9" rx="2" className={`rf-chair-seat rf-chair-seat--${variant}`} />
      <rect x="-4.5" y="-5.4" width="9" height="2.8" rx="1.3" className="rf-chair-back" />
      <rect x="-3" y="-1.5" width="6" height="4.5" rx="1.2" className="rf-chair-cushion" />
    </g>
  );
}

function Plant({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="rf-shadow">
      <circle r={r * 0.62} className="rf-plant-pot" />
      {[0, 55, 110, 165, 220, 275, 330].map((a, i) => (
        <ellipse
          key={a}
          cy={-r * 0.5}
          rx={r * 0.3}
          ry={r * 0.62}
          transform={`rotate(${a})`}
          className={i % 2 ? 'rf-plant-leaf-dark' : 'rf-plant-leaf-light'}
        />
      ))}
      <circle r={r * 0.2} className="rf-plant-core" />
    </g>
  );
}

function Sofa({
  x,
  y,
  w,
  h,
  variant = 'burgundy',
  r = 0,
  n = 3
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  variant?: 'burgundy' | 'espresso' | 'walnut' | 'crimson';
  r?: number;
  n?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`} className="rf-shadow">
      <rect width={w} height={h} rx="3" className={`rf-sofa-frame rf-sofa--${variant}`} />
      <rect x="1" y="1" width={w - 2} height={h * 0.3} rx="2" className="rf-sofa-back" />
      {Array.from({ length: n }, (_, i) => (
        <rect
          key={i}
          x={2 + i * ((w - 4) / n) + 0.4}
          y={h * 0.34}
          width={(w - 4) / n - 0.8}
          height={h * 0.58}
          rx="1.6"
          className={`rf-sofa-cushion rf-sofa--${variant}`}
        />
      ))}
    </g>
  );
}

function Lounger({
  x,
  y,
  w = 36,
  h = 12,
  variant = 'cyan'
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  variant?: 'cyan' | 'royal';
}) {
  return (
    <g className="rf-shadow">
      <rect x={x} y={y} width={w} height={h} rx="2.5" className={`rf-lounger-body rf-lounger-body--${variant}`} />
      <rect x={x + 1.5} y={y + 1.5} width={w * 0.24} height={h - 3} rx="1.5" className="rf-lounger-pillow" />
      <path d={`M${x + w * 0.3} ${y + 2}H${x + w - 2}`} className="rf-lounger-line" />
    </g>
  );
}

function Rug({
  x,
  y,
  w,
  h,
  variant,
  rx = 3
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  variant: 'olive' | 'wine' | 'teal';
  rx?: number;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={rx} className={`rf-rug-base rf-rug--${variant}`} />
      <rect
        x={x + 4}
        y={y + 4}
        width={w - 8}
        height={h - 8}
        rx={rx}
        className={`rf-rug-inner rf-rug-trim--${variant}`}
      />
      <rect x={x} y={y} width={w} height={h} rx={rx} className="rf-grain--rug" />
    </g>
  );
}

function Plate({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="3.1" className="rf-plate-outer" />
      <circle cx={x} cy={y} r="1.7" className="rf-plate-inner" />
    </g>
  );
}

/* ------------------------------------------------------------------ */
export function RoomFurniture({ theme }: RoomFurnitureProps) {
  switch (theme) {
    case 'spa':
      return (
        <Svg w={100} h={120}>
          <Floor pattern="spa" w={100} h={120} />
          {/* Jacuzzi */}
          <polygon
            points="16,6 44,6 54,16 54,42 44,52 16,52 6,42 6,16"
            className="rf-jacuzzi-shell rf-shadow"
          />
          <polygon
            points="19,11 41,11 48,18 48,40 41,47 19,47 12,40 12,18"
            className="rf-jacuzzi-water"
          />
          {[
            { r: 4, cls: 'rf-spa-ripple rf-spa-ripple--1' },
            { r: 8, cls: 'rf-spa-ripple rf-spa-ripple--2' },
            { r: 12, cls: 'rf-spa-ripple rf-spa-ripple--3' }
          ].map(({ r, cls }) => (
            <circle key={r} cx="30" cy="29" r={r} className={cls} />
          ))}
          {/* Camilla de masaje */}
          <g className="rf-shadow">
            <rect x="12" y="84" width="46" height="22" rx="4" className="rf-massage-base" />
            <rect x="14" y="86" width="42" height="18" rx="3" className="rf-massage-top" />
            <rect x="46" y="87" width="9" height="16" rx="3" className="rf-massage-head" />
            <rect x="26" y="86" width="5" height="18" className="rf-massage-band" />
          </g>
          {/* Carrito con toallas y velas */}
          <g className="rf-shadow">
            <rect x="64" y="86" width="16" height="18" rx="2" className="rf-cart-frame" />
            <rect x="66" y="88" width="12" height="6" rx="1" className="rf-towel-top" />
            <rect x="66" y="95" width="12" height="6" rx="1" className="rf-towel-bottom" />
          </g>
          <circle cx="62" cy="70" r="2" className="rf-candle-core" />
          <circle cx="62" cy="70" r="4.5" className="rf-candle-halo" />
          <Plant x={84} y={16} r={8} />
          <Plant x={88} y={56} r={6} />
        </Svg>
      );

    case 'theater':
      return (
        <Svg w={100} h={140}>
          <Floor pattern="carpet" w={100} h={140} />
          {/* Escenario y pantalla */}
          <rect x="6" y="0" width="88" height="14" className="rf-theater-stage" />
          <rect x="14" y="3" width="72" height="7" rx="1.5" className="rf-theater-screen" />
          <polygon points="14,10 86,10 98,56 2,56" className="rf-theater-beam" />
          {/* Pasillo con alfombra y filetes dorados */}
          <rect x="42" y="22" width="16" height="116" className="rf-theater-aisle" />
          <path d="M42 22V138M58 22V138" className="rf-theater-trim" />
          {[34, 58, 82, 106].flatMap((ry) =>
            [8, 24, 63, 79].map((sx) => (
              <g key={`${ry}-${sx}`} className="rf-shadow">
                <rect x={sx} y={ry} width="13" height="14" rx="2.5" className="rf-seat-back" />
                <rect x={sx} y={ry + 9.5} width="13" height="4.5" rx="2" className="rf-seat-front" />
                <rect x={sx + 2} y={ry + 2} width="9" height="6.5" rx="2" className="rf-seat-cushion" />
              </g>
            ))
          )}
          {/* Luces de pasillo */}
          {[30, 54, 78, 102, 126].map((ly) => (
            <g key={ly}>
              <circle cx="40" cy={ly} r="1.2" className="rf-candle-core" />
              <circle cx="60" cy={ly} r="1.2" className="rf-candle-core" />
            </g>
          ))}
        </Svg>
      );

    case 'lounge':
      return (
        <Svg w={120} h={140}>
          <Floor pattern="cream" w={120} h={140} />
          {/* Alfombra circular */}
          <circle cx="60" cy="60" r="34" className="rf-lounge-rug-outer" />
          <circle cx="60" cy="60" r="26" className="rf-lounge-rug-ring" />
          <circle cx="60" cy="60" r="18" className="rf-lounge-rug-inner" />
          <circle cx="60" cy="60" r="34" className="rf-grain--circle" />
          {/* Sillón huevo */}
          <g className="rf-shadow">
            <circle cx="20" cy="30" r="11" className="rf-egg-shell" />
            <circle cx="22" cy="30" r="6.5" className="rf-egg-seat" />
            <circle cx="20" cy="27" r="2.8" className="rf-egg-glint" />
          </g>
          {/* Sofá en L */}
          <Sofa x={44} y={84} w={60} h={17} variant="espresso" n={3} />
          <Sofa x={104} y={48} w={34} h={17} variant="espresso" r={90} n={2} />
          {/* Mesa de centro */}
          <g className="rf-shadow">
            <rect x="48" y="54" width="28" height="14" rx="2" className="rf-coffee-wood" />
            <rect x="50" y="56" width="24" height="10" rx="1.5" className="rf-coffee-glass" />
          </g>
          {/* Aparador */}
          <g className="rf-shadow">
            <rect x="74" y="8" width="34" height="12" rx="2" className="rf-cabinet-wood" />
            <circle cx="84" cy="14" r="3" className="rf-gold-ornament" />
            <rect x="92" y="10" width="12" height="8" rx="1" className="rf-mirror-pane" />
          </g>
          {/* Planta en el saliente inferior central */}
          <Plant x={84} y={124} r={7} />
        </Svg>
      );

    case 'observatory':
      return (
        <Svg w={120} h={150}>
          <Floor pattern="slate" w={120} h={150} />
          {/* Ventanal curvo con luz */}
          <path d="M52,6 Q112,8 114,66 L94,66 Q92,26 52,24 Z" className="rf-bay-window" />
          <path d="M52,24 Q92,26 94,66 L60,100 L30,50 Z" className="rf-bay-light" />
          {/* Telescopio */}
          <g className="rf-shadow">
            <line x1="72" y1="48" x2="98" y2="22" className="rf-scope-tube" />
            <line x1="72" y1="48" x2="98" y2="22" className="rf-scope-highlight" />
            <circle cx="70" cy="50" r="6" className="rf-scope-base" />
            <circle cx="70" cy="50" r="2.5" className="rf-scope-lens" />
          </g>
          {/* Globo terráqueo */}
          <g className="rf-shadow">
            <circle cx="38" cy="34" r="11" className="rf-globe-sphere" />
            <ellipse cx="38" cy="34" rx="11" ry="4" className="rf-globe-meridian" />
            <path d="M38 23V45" className="rf-globe-meridian" />
          </g>
          {/* Estantería con libros */}
          <g className="rf-shadow">
            <rect x="4" y="24" width="14" height="62" className="rf-bookshelf-frame" />
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} x="6" y={26 + i * 5} width="10" height="3.6" className={`rf-book--${i % 5}`} />
            ))}
          </g>
          {/* Escritorio caoba */}
          <g className="rf-shadow">
            <path d="M74,90 Q104,92 108,136 L88,140 Q84,108 66,106 Z" className="rf-desk-mahogany" />
            <path d="M76,94 Q100,96 104,132" className="rf-desk-sheen" />
            <rect
              x="86"
              y="108"
              width="9"
              height="6"
              rx="1"
              className="rf-desk-paper"
              transform="rotate(20 90 111)"
            />
          </g>
          {/* Sillón de lectura */}
          <Sofa x={30} y={76} w={22} h={20} variant="walnut" n={1} />
          <Plant x={14} y={112} r={7} />
        </Svg>
      );

    case 'patio':
      return (
        <Svg w={130} h={130}>
          <Floor pattern="planks" w={130} h={130} />
          {/* Zona escalonada clara */}
          <rect x="86" y="14" width="38" height="102" className="rf-floor--planks" />
          <rect x="86" y="14" width="38" height="102" className="rf-patio-step" />
          {/* Mesa redonda con 4 sillas */}
          <Chair x={44} y={17} r={0} variant="ivory" />
          <Chair x={44} y={55} r={180} variant="ivory" />
          <Chair x={25} y={36} r={-90} variant="ivory" />
          <Chair x={63} y={36} r={90} variant="ivory" />
          <g className="rf-shadow">
            <circle cx="44" cy="36" r="13" className="rf-patio-table-rim" />
            <circle cx="44" cy="36" r="9" className="rf-patio-table-top" />
            <circle cx="44" cy="36" r="3" className="rf-patio-table-hub" />
          </g>
          {/* Camastros */}
          <Lounger x={16} y={82} />
          <Lounger x={16} y={102} />
          {/* Jardineras */}
          {[18, 100].map((py) => (
            <g key={py} className="rf-shadow">
              <rect x="94" y={py} width="22" height="12" rx="2" className="rf-planter-box" />
              <rect x="96" y={py + 2} width="18" height="8" rx="1.5" className="rf-planter-hedge" />
            </g>
          ))}
          <Plant x={16} y={16} r={10} />
        </Svg>
      );

    case 'hall':
      return (
        <Svg w={150} h={130}>
          <Floor pattern="parquet" w={150} h={130} />
          <Rug x={28} y={40} w={86} h={50} variant="olive" />
          <ellipse cx="71" cy="65" rx="22" ry="11" className="rf-hall-medallion" />
          <ellipse cx="71" cy="65" rx="10" ry="5" className="rf-hall-medallion-core" />
          {/* Consola y vitral */}
          <g className="rf-shadow">
            <rect x="134" y="34" width="10" height="62" rx="2" className="rf-hall-window-frame" />
            <rect x="136" y="38" width="6" height="54" className="rf-hall-window-pane" />
          </g>
          {/* Mesas auxiliares con lámpara */}
          {[10, 106].map((ty) => (
            <g key={ty} className="rf-shadow">
              <rect x="10" y={ty} width="16" height="14" rx="2" className="rf-side-table" />
              <circle cx="18" cy={ty + 7} r="3.8" className="rf-lamp-shade" />
            </g>
          ))}
          <Plant x={122} y={14} r={7} />
          <Plant x={122} y={116} r={7} />
        </Svg>
      );

    case 'kitchen':
      return (
        <Svg w={130} h={140}>
          <Floor pattern="terra" w={130} h={140} />
          {/* Isla con taburetes */}
          {[44, 60, 76].map((sx) => (
            <g key={sx} className="rf-shadow">
              <circle cx={sx} cy="70" r="4.3" className="rf-stool-seat" />
              <circle cx={sx} cy="70" r="2" className="rf-stool-cap" />
            </g>
          ))}
          <g className="rf-shadow">
            <rect x="36" y="36" width="48" height="28" rx="3" className="rf-island-top" />
            <rect x="40" y="40" width="40" height="20" rx="2" className="rf-island-inlay" />
            <rect x="50" y="44" width="12" height="12" className="rf-island-board" />
          </g>
          {/* Encimera inferior */}
          <g className="rf-shadow">
            <rect x="8" y="106" width="114" height="26" className="rf-counter-body" />
            <rect x="8" y="106" width="114" height="5" className="rf-counter-lip" />
            {/* Estufa */}
            <rect x="46" y="110" width="26" height="20" className="rf-stove-body" />
            {[
              [53, 116],
              [65, 116],
              [53, 124],
              [65, 124]
            ].map(([cx, cy]) => (
              <g key={`${cx}${cy}`}>
                <circle cx={cx} cy={cy} r="3.6" className="rf-burner-core" />
                <circle cx={cx} cy={cy} r="2.2" className="rf-burner-ring" />
              </g>
            ))}
            {/* Fregadero doble */}
            <rect x="82" y="112" width="14" height="14" rx="2" className="rf-sink-basin" />
            <rect x="100" y="112" width="14" height="14" rx="2" className="rf-sink-basin" />
            <circle cx="98" cy="109" r="1.4" className="rf-faucet" />
          </g>
          {/* Refrigerador */}
          <g className="rf-shadow">
            <rect x="88" y="16" width="26" height="24" rx="2" className="rf-fridge-body" />
            <path d="M88 28H114" className="rf-fridge-seam" />
          </g>
          <Plant x={14} y={20} r={7} />
        </Svg>
      );

    case 'dining':
      return (
        <Svg w={130} h={180}>
          <Floor pattern="brick" w={130} h={180} />
          <Rug x={30} y={42} w={70} h={126} variant="wine" />
          {/* Sillas */}
          {[64, 90, 116, 142].map((cy) => (
            <g key={cy}>
              <Chair x={27} y={cy} r={-90} />
              <Chair x={103} y={cy} r={90} />
            </g>
          ))}
          <Chair x={65} y={36} r={0} />
          <Chair x={65} y={172} r={180} />
          {/* Mesa larga de banquete */}
          <g className="rf-shadow">
            <rect x="40" y="50" width="50" height="112" rx="4" className="rf-banquet-frame" />
            <rect x="43" y="53" width="44" height="106" rx="3" className="rf-banquet-cloth" />
            <path d="M43 53V159M87 53V159" className="rf-banquet-seam" />
          </g>
          {/* Servicio */}
          {[68, 92, 116, 140].map((py) => (
            <g key={py}>
              <Plate x={50} y={py} />
              <Plate x={80} y={py} />
              <circle cx="46" cy={py + 4} r="1.2" className="rf-glass-cup" />
              <circle cx="84" cy={py + 4} r="1.2" className="rf-glass-cup" />
            </g>
          ))}
          {/* Candelabro y centros */}
          <g className="rf-shadow">
            <rect x="60" y="100" width="10" height="16" rx="2" className="rf-candelabra" />
            {[102, 108, 114].map((cy) => (
              <circle key={cy} cx="65" cy={cy} r="1.6" className="rf-flame" />
            ))}
            <circle cx="65" cy="78" r="5" className="rf-centerpiece" />
            <circle cx="65" cy="138" r="5" className="rf-centerpiece" />
          </g>
          <Plant x={24} y={14} r={7} />
        </Svg>
      );

    case 'guest':
      return (
        <Svg w={150} h={150}>
          <Floor pattern="cream" w={150} h={150} />
          <Rug x={40} y={64} w={58} h={32} variant="teal" />
          <Sofa x={46} y={22} w={58} h={22} variant="crimson" n={3} />
          {/* Mueble TV */}
          <g className="rf-shadow">
            <rect x="52" y="6" width="46" height="9" rx="1.5" className="rf-tv-stand" />
            <rect x="60" y="8" width="30" height="4.5" rx="1" className="rf-tv-screen" />
          </g>
          {/* Cama */}
          <g className="rf-shadow">
            <rect x="76" y="102" width="66" height="44" rx="3" className="rf-bed-frame" />
            <rect x="79" y="105" width="60" height="38" rx="2" className="rf-bed-sheet" />
            <rect x="79" y="116" width="46" height="27" rx="2" className="rf-bed-blanket" />
            <path d="M79 116H125" className="rf-bed-fold" />
            <rect x="124" y="107" width="13" height="14" rx="3" className="rf-pillow" />
            <rect x="124" y="126" width="13" height="14" rx="3" className="rf-pillow" />
          </g>
          {/* Buró con lámpara */}
          <g className="rf-shadow">
            <rect x="56" y="124" width="14" height="16" rx="2" className="rf-cabinet-wood" />
            <circle cx="63" cy="132" r="4" className="rf-lamp-shade" />
          </g>
          <Plant x={14} y={134} r={8} />
        </Svg>
      );

    case 'pool':
      return (
        <Svg w={180} h={120}>
          <Floor pattern="cream" w={180} h={120} />
          {/* Borde (coping) y agua */}
          <path
            d="M28,60 C28,28 66,24 90,36 C114,48 152,26 152,60 C152,94 114,72 90,84 C66,96 28,92 28,60 Z"
            className="rf-pool-coping rf-shadow"
          />
          <path
            d="M33,60 C33,32 67,29 90,40 C113,51 147,31 147,60 C147,89 113,69 90,80 C67,91 33,88 33,60 Z"
            className="rf-pool-water"
          />
          {/* Reflejos de agua */}
          <path
            d="M44 52Q56 46 68 52T92 52M96 62Q110 56 122 62T140 60M50 70Q62 64 74 70"
            className="rf-pool-ripple"
          />
          {/* Escalera */}
          <path d="M142 52V66M146 52V66" className="rf-pool-ladder" />
          {/* Tumbonas con toalla */}
          <Lounger x={58} y={98} w={22} h={11} variant="royal" />
          <Lounger x={100} y={98} w={22} h={11} variant="royal" />
          <Plant x={14} y={14} r={9} />
          <Plant x={166} y={14} r={9} />
          <Plant x={14} y={106} r={9} />
          <Plant x={166} y={106} r={9} />
        </Svg>
      );
  }
}