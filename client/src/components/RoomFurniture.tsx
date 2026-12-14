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

export function RoomFurniture({ theme }: RoomFurnitureProps) {
  switch (theme) {
    case 'spa':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 100 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Piso mosaico claro */}
          <rect width="100" height="120" fill="#dcd6c8" />
          {/* Jacuzzi octogonal superior izquierdo */}
          <polygon
            points="16,6 44,6 54,16 54,42 44,52 16,52 6,42 6,16"
            fill="#f8fafc"
            stroke="#94a3b8"
            strokeWidth="2"
          />
          <polygon
            points="19,11 41,11 48,18 48,40 41,47 19,47 12,40 12,18"
            fill="#38bdf8"
            stroke="#0284c7"
            strokeWidth="1.5"
          />
          <circle cx="30" cy="29" r="9" fill="#7dd3fc" opacity="0.55" />
          {/* Planta esquina */}
          <circle cx="84" cy="14" r="7" fill="#15803d" />
          <circle cx="82" cy="12" r="4" fill="#22c55e" />
          {/* Camilla de masaje azul inferior */}
          <rect
            x="12"
            y="84"
            width="46"
            height="22"
            rx="4"
            fill="#0284c7"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <rect x="46" y="87" width="8" height="16" rx="2" fill="#e0f2fe" />
          {/* Mesa auxiliar con toallas */}
          <rect
            x="68"
            y="86"
            width="20"
            height="18"
            rx="2"
            fill="#78350f"
          />
          <circle cx="78" cy="95" r="4" fill="#f8fafc" />
        </svg>
      );

    case 'theater':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 100 140"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Alfombra oscura de sala de cine */}
          <rect width="100" height="140" fill="#231215" />
          {/* Pantalla iluminada arriba */}
          <rect x="14" y="4" width="72" height="8" rx="2" fill="#bae6fd" />
          <polygon
            points="14,12 86,12 96,42 4,42"
            fill="#38bdf8"
            opacity="0.14"
          />
          {/* Pasillo central rojo */}
          <rect x="42" y="24" width="16" height="112" fill="#991b1b" />
          {/* 4 Filas de butacas rojas izquierda y derecha */}
          {[34, 58, 82, 106].map((rowY) => (
            <g key={rowY}>
              {/* Izquierda */}
              <rect
                x="8"
                y={rowY}
                width="13"
                height="14"
                rx="2"
                fill="#dc2626"
                stroke="#450a0a"
                strokeWidth="1.5"
              />
              <rect
                x="24"
                y={rowY}
                width="13"
                height="14"
                rx="2"
                fill="#dc2626"
                stroke="#450a0a"
                strokeWidth="1.5"
              />
              {/* Derecha */}
              <rect
                x="63"
                y={rowY}
                width="13"
                height="14"
                rx="2"
                fill="#dc2626"
                stroke="#450a0a"
                strokeWidth="1.5"
              />
              <rect
                x="79"
                y={rowY}
                width="13"
                height="14"
                rx="2"
                fill="#dc2626"
                stroke="#450a0a"
                strokeWidth="1.5"
              />
            </g>
          ))}
        </svg>
      );

    case 'lounge':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 120 140"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Piso crema cálido */}
          <rect width="120" height="140" fill="#efe6d5" />
          {/* Alfombra circular central */}
          <circle
            cx="60"
            cy="68"
            r="34"
            fill="#d6c3a5"
            stroke="#b0946b"
            strokeWidth="2"
          />
          {/* Sillón huevo moderno arriba izquierda */}
          <circle
            cx="22"
            cy="34"
            r="11"
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth="1.5"
          />
          <circle cx="24" cy="34" r="6" fill="#dc2626" />
          {/* Sofá en L marrón abajo derecha */}
          <path
            d="M44,96 H104 V62 H88 V82 H44 Z"
            fill="#451a03"
            stroke="#1c0a00"
            strokeWidth="2"
          />
          {/* Mesita de centro */}
          <rect
            x="52"
            y="60"
            width="26"
            height="14"
            rx="2"
            fill="#78350f"
          />
          {/* Mueble superior derecho */}
          <rect x="74" y="8" width="34" height="12" rx="2" fill="#5c2d16" />
        </svg>
      );

    case 'observatory':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 120 150"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Piso azul pizarra claro */}
          <rect width="120" height="150" fill="#b8d4de" />
          {/* Ventanal curvo superior derecho */}
          <path
            d="M52,6 Q112,8 114,66 L94,66 Q92,26 52,24 Z"
            fill="#e0f2fe"
            stroke="#475569"
            strokeWidth="2"
          />
          {/* Telescopio apuntando al ventanal */}
          <line
            x1="74"
            y1="44"
            x2="96"
            y2="24"
            stroke="#1e293b"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="72" cy="46" r="5" fill="#d97706" />
          {/* Globo terráqueo */}
          <circle
            cx="38"
            cy="34"
            r="11"
            fill="#c2410c"
            stroke="#7c2d12"
            strokeWidth="2"
          />
          {/* Estantería izquierda */}
          <rect x="6" y="28" width="12" height="58" fill="#5c2d16" />
          {/* Escritorio curvo rojo/caoba inferior derecho */}
          <path
            d="M66,92 Q96,94 102,132 L82,136 Q78,108 58,106 Z"
            fill="#7f1d1d"
            stroke="#450a0a"
            strokeWidth="2"
          />
          {/* Sillón de lectura */}
          <rect x="26" y="76" width="22" height="20" rx="4" fill="#3f2312" />
        </svg>
      );

    case 'patio':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 130 130"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Deck de madera cálida */}
          <rect width="130" height="130" fill="#854d27" />
          {[16, 32, 48, 64, 80, 96, 112].map((x) => (
            <line
              key={x}
              x1={x}
              y1="0"
              x2={x}
              y2="130"
              stroke="#5c3317"
              strokeWidth="1"
            />
          ))}
          {/* Zona escalonada derecha más clara */}
          <rect x="86" y="14" width="38" height="102" fill="#c89d74" />
          {/* Planta esquina superior izquierda */}
          <circle cx="16" cy="16" r="10" fill="#15803d" />
          <circle cx="14" cy="14" r="5" fill="#4ade80" />
          {/* Mesa redonda exterior con 4 sillas */}
          <circle
            cx="44"
            cy="36"
            r="13"
            fill="#713f12"
            stroke="#fde68a"
            strokeWidth="1.5"
          />
          <rect x="39" y="17" width="10" height="5" rx="1" fill="#451a03" />
          <rect x="39" y="50" width="10" height="5" rx="1" fill="#451a03" />
          <rect x="25" y="31" width="5" height="10" rx="1" fill="#451a03" />
          <rect x="58" y="31" width="5" height="10" rx="1" fill="#451a03" />
          {/* Dos camastros turquesa abajo izquierda */}
          <rect
            x="16"
            y="82"
            width="36"
            height="12"
            rx="2"
            fill="#06b6d4"
            stroke="#164e63"
            strokeWidth="1.5"
          />
          <rect x="18" y="84" width="8" height="8" rx="1" fill="#ecfeff" />
          <rect
            x="16"
            y="102"
            width="36"
            height="12"
            rx="2"
            fill="#06b6d4"
            stroke="#164e63"
            strokeWidth="1.5"
          />
          <rect x="18" y="104" width="8" height="8" rx="1" fill="#ecfeff" />
          {/* Jardineras verdes a la derecha */}
          <rect x="94" y="18" width="22" height="12" rx="2" fill="#166534" />
          <rect x="94" y="100" width="22" height="12" rx="2" fill="#166534" />
        </svg>
      );

    case 'pool':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 180 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Terraza de losa clara alrededor de la piscina */}
          <rect width="180" height="120" fill="#cbd5e1" />
          {/* Plantas en las 4 esquinas */}
          <circle cx="14" cy="14" r="8" fill="#15803d" />
          <circle cx="166" cy="14" r="8" fill="#15803d" />
          <circle cx="14" cy="106" r="8" fill="#15803d" />
          <circle cx="166" cy="106" r="8" fill="#15803d" />
          {/* Silueta orgánica de la piscina */}
          <path
            d="M28,60 C28,28 66,24 90,36 C114,48 152,26 152,60 C152,94 114,72 90,84 C66,96 28,92 28,60 Z"
            fill="#0ea5e9"
            stroke="#f8fafc"
            strokeWidth="4"
          />
          <path
            d="M36,60 C36,36 68,32 90,42 C112,52 144,34 144,60 C144,86 112,68 90,78 C68,88 36,84 36,60 Z"
            fill="#38bdf8"
            opacity="0.65"
          />
          {/* Tumbonas en el borde inferior */}
          <rect x="64" y="98" width="12" height="16" rx="2" fill="#1d4ed8" />
          <rect x="104" y="98" width="12" height="16" rx="2" fill="#1d4ed8" />
        </svg>
      );

    case 'hall':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 150 130"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Piso parquet dorado */}
          <rect width="150" height="130" fill="#d99b38" />
          {/* Alfombra verde oliva central */}
          <rect
            x="28"
            y="42"
            width="86"
            height="46"
            rx="4"
            fill="#657b32"
            stroke="#fef08a"
            strokeWidth="2"
          />
          <rect
            x="35"
            y="49"
            width="72"
            height="32"
            rx="2"
            fill="none"
            stroke="#3f4d1f"
            strokeWidth="1.5"
          />
          {/* Consola y vitral en pared derecha */}
          <rect x="134" y="34" width="10" height="62" rx="2" fill="#1e293b" />
          {/* Mesas auxiliares en esquinas */}
          <rect x="10" y="10" width="16" height="14" rx="2" fill="#78350f" />
          <rect x="10" y="106" width="16" height="14" rx="2" fill="#78350f" />
        </svg>
      );

    case 'kitchen':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 130 140"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Piso baldosa terracota */}
          <rect width="130" height="140" fill="#e5b38a" />
          {/* Isla central de cocina */}
          <rect
            x="38"
            y="38"
            width="44"
            height="24"
            rx="3"
            fill="#fef3c7"
            stroke="#92400e"
            strokeWidth="2"
          />
          <rect x="48" y="44" width="12" height="12" fill="#d97706" />
          {/* Encimera inferior completa con estufa y fregadero */}
          <rect
            x="8"
            y="108"
            width="114"
            height="24"
            fill="#f8fafc"
            stroke="#64748b"
            strokeWidth="1.5"
          />
          {/* Estufa de 4 quemadores */}
          <rect x="46" y="110" width="26" height="20" fill="#334155" />
          <circle cx="53" cy="116" r="3" fill="#94a3b8" />
          <circle cx="65" cy="116" r="3" fill="#94a3b8" />
          <circle cx="53" cy="124" r="3" fill="#94a3b8" />
          <circle cx="65" cy="124" r="3" fill="#94a3b8" />
          {/* Fregadero doble */}
          <rect x="82" y="112" width="14" height="14" rx="2" fill="#bae6fd" />
          <rect x="100" y="112" width="14" height="14" rx="2" fill="#bae6fd" />
        </svg>
      );

    case 'dining':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 130 180"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Duela de madera */}
          <rect width="130" height="180" fill="#c26d38" />
          {/* Alfombra oscura bajo la mesa */}
          <rect
            x="32"
            y="44"
            width="66"
            height="122"
            rx="4"
            fill="#5c1d16"
            stroke="#fbbf24"
            strokeWidth="1.5"
          />
          {/* Sillas laterales (4 izquierda, 4 derecha, 1 cabecera) */}
          {[58, 84, 110, 136].map((cy) => (
            <g key={cy}>
              <rect
                x="22"
                y={cy}
                width="12"
                height="13"
                rx="2"
                fill="#fef3c7"
                stroke="#78350f"
                strokeWidth="1.5"
              />
              <rect
                x="96"
                y={cy}
                width="12"
                height="13"
                rx="2"
                fill="#fef3c7"
                stroke="#78350f"
                strokeWidth="1.5"
              />
            </g>
          ))}
          <rect
            x="58"
            y="34"
            width="14"
            height="11"
            rx="2"
            fill="#fef3c7"
            stroke="#78350f"
            strokeWidth="1.5"
          />
          {/* Mesa larga de banquete */}
          <rect
            x="40"
            y="50"
            width="50"
            height="110"
            rx="4"
            fill="#fef9c3"
            stroke="#78350f"
            strokeWidth="2.5"
          />
          {/* Platos y centros de mesa */}
          <circle cx="65" cy="76" r="5" fill="#dc2626" />
          <circle cx="65" cy="108" r="6" fill="#d97706" />
          <circle cx="65" cy="140" r="5" fill="#dc2626" />
        </svg>
      );

    case 'guest':
      return (
        <svg
          className="room-svg-layer"
          viewBox="0 0 150 150"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Piso crema */}
          <rect width="150" height="150" fill="#e7dcc8" />
          {/* Sofá rojo superior */}
          <rect
            x="46"
            y="24"
            width="58"
            height="20"
            rx="4"
            fill="#991b1b"
            stroke="#450a0a"
            strokeWidth="2"
          />
          {/* Alfombra decorativa central */}
          <rect
            x="42"
            y="66"
            width="52"
            height="26"
            rx="3"
            fill="#0d9488"
            opacity="0.7"
          />
          {/* Cama matrimonial abajo a la derecha */}
          <rect
            x="76"
            y="102"
            width="64"
            height="42"
            rx="3"
            fill="#d6b49c"
            stroke="#5c3317"
            strokeWidth="2"
          />
          {/* Almohadas */}
          <rect x="122" y="107" width="12" height="14" rx="2" fill="#f8fafc" />
          <rect x="122" y="125" width="12" height="14" rx="2" fill="#f8fafc" />
          {/* Edredón */}
          <rect x="78" y="104" width="38" height="38" fill="#b48a72" />
          {/* Buró con lámpara */}
          <rect x="56" y="124" width="14" height="16" rx="2" fill="#5c2d16" />
        </svg>
      );
  }
}