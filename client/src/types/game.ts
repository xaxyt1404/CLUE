export interface PlayerIdentity {
  id: string;
  name: string;
  isGuest: boolean;
}

export interface CharacterInfo {
  id: string;
  name: string;
  shortName: string;
  colorName: string;
  cssVar: string;
  role: string;
  quote: string;
  trait: string;
  bio: string;
  powerName: string;
  powerDescription: string;
}

export interface MapOption {
  id: string;
  name: string;
  subtitle: string;
  roomsCount: number;
  poolLocation: string;
}

export const CHARACTERS: CharacterInfo[] = [
  {
    id: 'scarlett',
    name: 'Srta. Escarlata',
    shortName: 'ESCARLATA',
    colorName: 'Rojo',
    cssVar: 'var(--char-scarlett)',
    role: 'Actriz famosa y celebridad de los tabloides',
    quote: '«¿Qué? ¿No sabes quién soy?»',
    trait: '— Manipuladora y encantadora',
    bio: 'Conocida por su encanto, astucia y capacidad para atraer todos los reflectores en cualquier evento exclusivo. Aunque parece disfrutar del lujo y la fama, sabe moverse en las sombras para conseguir información comprometedora sobre los demás invitados y proteger sus propios escándalos.',
    powerName: 'Mirada Indiscreta',
    powerDescription: 'Una vez por partida, puedes mirar una carta que un jugador le acaba de mostrar a otro.'
  },
  {
    id: 'mustard',
    name: 'Entrenador Mostaza',
    shortName: 'MOSTAZA',
    colorName: 'Amarillo',
    cssVar: 'var(--char-mustard)',
    role: 'Exestrella del fútbol convertida en figura mediática',
    quote: '«¿Alguna vez te conté sobre mis gloriosos años en el fútbol?»',
    trait: '— Un hombre fuerte y atlético, un gran jugador estrella',
    bio: 'Tras alcanzar la gloria en las canchas, mantiene una imagen de disciplina, competitividad y éxito. Sin embargo, detrás de su fachada de ganador impecable se esconde alguien dispuesto a todo por mantener su estatus y ocultar los tratos turbios que financiaron su carrera.',
    powerName: 'Segundo Tiempo',
    powerDescription: 'Una vez por partida, puedes moverte dos veces: lanza los dados, muévete y vuelve a lanzar.'
  },
  {
    id: 'white',
    name: 'Sra. Blanco',
    shortName: 'BLANCO',
    colorName: 'Blanco',
    cssVar: 'var(--char-white)',
    role: 'Exestrella infantil de televisión en busca de fama',
    quote: '«Estoy cansada de que me pasen por alto y no recibir lo que me corresponde.»',
    trait: '— Frustrada y celosa',
    bio: 'Creció frente a las cámaras y nunca superó haber perdido su fama. Asiste a las fiestas más exclusivas de la alta sociedad intentando relanzar su carrera a toda costa, guardando profundos rencores contra quienes la desplazaron de la industria.',
    powerName: 'Entrada Triunfal',
    powerDescription: 'Una vez por partida, puedes moverte a cualquier habitación que no tenga pasadizo secreto.'
  },
  {
    id: 'green',
    name: 'Sr. Verdi',
    shortName: 'VERDI',
    colorName: 'Verde',
    cssVar: 'var(--char-green)',
    role: 'Hombre de negocios y relaciones públicas',
    quote: '«Haré eso por ti... ¿Qué harás tú por mí?»',
    trait: '— Astuto y profesional',
    bio: 'Conoce a todo el mundo y sabe exactamente qué favores cobrar. Siempre tiene acceso a los lugares más exclusivos, consigue lo imposible y maneja secretos de la élite que lo convierten en un invitado tan indispensable como peligroso.',
    powerName: 'Contactos VIP',
    powerDescription: 'Una vez por partida, puedes iniciar un Rumor en una habitación vacía en la que no estés. El sospechoso nombrado se mueve a esa habitación.'
  },
  {
    id: 'peacock',
    name: 'Sra. Azulino',
    shortName: 'AZULINO',
    colorName: 'Azul',
    cssVar: 'var(--char-peacock)',
    role: 'Socialité de alta alcurnia de familia política',
    quote: '«La única forma de que algo se haga bien es haciéndolo yo misma.»',
    trait: '— Poderosa y de corazón frío',
    bio: 'Acostumbrada a dictar las reglas de etiqueta y a mover influencias desde las altas esferas, utiliza su reputación intachable como escudo mientras manipula las situaciones a su favor para que ningún escándalo manche su apellido.',
    powerName: 'Cobro de Favor',
    powerDescription: 'Una vez por partida, puedes elegir a alguien a quien le hayas mostrado una carta en algún momento para que te muestre una carta.'
  },
  {
    id: 'plum',
    name: 'Profesor Moradillo',
    shortName: 'MORADILLO',
    colorName: 'Morado',
    cssVar: 'var(--char-plum)',
    role: 'Multimillonario diseñador de videojuegos y genio tech',
    quote: '«Por fin YO soy el grupo popular.»',
    trait: '— Inteligente y astuto',
    bio: 'Hizo su fortuna creando mundos virtuales antes de cumplir los treinta. Analítico, calculador y siempre un paso adelante, ve la vida —y las intrigas de la mansión— como un tablero de estrategia donde cada invitado es una pieza más.',
    powerName: 'Doble Hipótesis',
    powerDescription: 'Una vez por partida, puedes iniciar dos Rumores en el mismo turno.'
  },
  {
    id: 'rose',
    name: 'Lady Rosa',
    shortName: 'ROSA',
    colorName: 'Rosa',
    cssVar: 'var(--char-rose)',
    role: 'Magnate de la moda e ícono de redes sociales',
    quote: '«La inocencia es el disfraz más útil en un lugar lleno de secretos.»',
    trait: '— Dulce y observadora',
    bio: 'Construyó un imperio cosmético a base de exclusividad, tendencias y escándalos calculados. Detrás de cada transmisión en vivo y cada sonrisa frente a las cámaras, estudia las debilidades de sus rivales para asegurarse de ser siempre quien controle la narrativa.',
    powerName: 'Mirada Perspicaz',
    powerDescription: 'Una vez por partida, cuando un jugador te muestre una carta para desmentir tu Rumor, puedes mirar una segunda carta al azar de ese mismo jugador.'
  },
  {
    id: 'brunette',
    name: 'M. Brunette',
    shortName: 'BRUNETTE',
    colorName: 'Café',
    cssVar: 'var(--char-brunette)',
    role: 'Crítico gastronómico y coleccionista de arte',
    quote: '«El dinero compra silencio, pero un buen detective compra la verdad.»',
    trait: '— Sofisticado y calculador',
    bio: 'Una sola reseña suya puede encumbrar o arruinar la reputación de los anfitriones más poderosos. Observador silencioso y de gustos impecables, aprovecha las cenas privadas para escuchar conversaciones ajenas y descubrir los secretos mejor guardados de la élite.',
    powerName: 'Paso Calculado',
    powerDescription: 'Una vez por partida, en lugar de lanzar los dados, puedes elegir el número exacto de pasos que quieres avanzar (entre 2 y 12).'
  }
];

export const MAP_OPTIONS: MapOption[] = [
  {
    id: 'mansion',
    name: 'Mansión Tudor',
    subtitle: 'El clásico recinto de gala con pasillos amplios y jardín central',
    roomsCount: 9,
    poolLocation: 'Piscina en el patio central'
  },
  {
    id: 'hotel',
    name: 'Gran Hotel Riviera',
    subtitle: 'Suites de lujo, terraza panorámica y corredores interconectados',
    roomsCount: 9,
    poolLocation: 'Piscina en la terraza norte'
  },
  {
    id: 'yacht',
    name: 'Mega Yate Eclipse',
    subtitle: 'Cubiertas estrechas, camarotes VIP y helipuerto privado',
    roomsCount: 9,
    poolLocation: 'Piscina en la cubierta de popa'
  }
];

export const WEAPONS = [
  'Candelabro',
  'Cuchillo',
  'Cuerda',
  'Pistola',
  'Bate de béisbol',
  'Mancuerna',
  'Trofeo',
  'Hacha',
  'Veneno',
] as const;

export type WeaponName = (typeof WEAPONS)[number];

export interface IntrigueCard {
  id: string;
  type: 'TIME' | 'ACTION';
  title: string;
  timing: string;
  description: string;
}

export const INTRIGUE_ACTION_TEMPLATES: Omit<IntrigueCard, 'id'>[] = [
  {
    type: 'ACTION',
    title: 'Toma otro turno',
    timing: 'Al terminar tu movimiento o rumor',
    description: 'Obtienes un turno adicional completo inmediatamente.',
  },
  {
    type: 'ACTION',
    title: 'Mueve cualquier jugador al inicio',
    timing: 'En cualquier momento (fuera de rumor/acusación)',
    description: 'Devuelve la ficha de cualquier sospechoso a su casilla inicial.',
  },
  {
    type: 'ACTION',
    title: 'Suma +6 a tus dados',
    timing: 'En tu turno, justo al detenerse los dados',
    description: 'Añade 6 pasos extra a tu movimiento de este turno.',
  },
  {
    type: 'ACTION',
    title: 'Muévete a cualquier habitación',
    timing: 'En tu turno, justo al detenerse los dados',
    description: 'Traslada tu ficha directamente a cualquier sala del tablero.',
  },
  {
    type: 'ACTION',
    title: 'El rumor queda sin respuesta',
    timing: 'Mientras un rival elige los elementos del rumor',
    description: 'Anula el rumor actual antes de que se muestren pistas.',
  },
  {
    type: 'ACTION',
    title: 'Puedes ver la carta',
    timing: 'Durante la resolución de un rumor ajeno',
    description: 'Observa en secreto la carta que un jugador muestra a otro.',
  },
  {
    type: 'ACTION',
    title: 'Jugador a tu derecha muestra carta',
    timing: 'En cualquier momento (fuera de rumor/acusación)',
    description: 'El siguiente jugador en el orden circular debe mostrarte una pista.',
  },
  {
    type: 'ACTION',
    title: 'Quédate en la habitación e inicia rumor',
    timing: 'En tu turno, dentro de cualquier sala',
    description: 'Permite formular un rumor incluso si hay otro sospechoso dentro.',
  },
];