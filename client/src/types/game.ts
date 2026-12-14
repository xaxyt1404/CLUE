export interface PlayerIdentity {
  id: string;
  name: string;
  isGuest: boolean;
}

export interface CharacterInfo {
  id: string;
  name: string;
  colorName: string;
  cssVar: string;
  role: string;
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
    colorName: 'Rojo',
    cssVar: 'var(--char-scarlett)',
    role: 'Actriz famosa y celebridad de los tabloides',
    bio: 'Conocida por su encanto, astucia y capacidad para atraer todos los reflectores en cualquier evento exclusivo. Aunque parece disfrutar del lujo y la fama, sabe moverse en las sombras para conseguir información comprometedora sobre los demás invitados y proteger sus propios escándalos.',
    powerName: 'Mirada Indiscreta',
    powerDescription: 'Mira en secreto la carta de Rumor que otro jugador le esté mostrando a un oponente durante la resolución de un rumor.'
  },
  {
    id: 'mustard',
    name: 'Entrenador Mostaza',
    colorName: 'Amarillo',
    cssVar: 'var(--char-mustard)',
    role: 'Exestrella del fútbol convertida en figura mediática',
    bio: 'Tras alcanzar la gloria en las canchas, mantiene una imagen de disciplina, competitividad y éxito. Sin embargo, detrás de su fachada de ganador impecable se esconde alguien dispuesto a todo por mantener su estatus y ocultar los tratos turbios que financiaron su carrera.',
    powerName: 'Segundo Tiempo',
    powerDescription: 'Vuelve a lanzar ambos dados inmediatamente después de haber realizado tu tirada de movimiento.'
  },
  {
    id: 'white',
    name: 'Sra. Blanco',
    colorName: 'Blanco',
    cssVar: 'var(--char-white)',
    role: 'Exestrella infantil de televisión en busca de fama',
    bio: 'Creció frente a las cámaras y nunca superó haber perdido su fama. Asiste a las fiestas más exclusivas de la alta sociedad intentando relanzar su carrera a toda costa, guardando profundos rencores contra quienes la desplazaron de la industria.',
    powerName: 'Entrada Triunfal',
    powerDescription: 'Muévete directamente a cualquier habitación del tablero (excepto la Piscina) sin importar el resultado de los dados.'
  },
  {
    id: 'green',
    name: 'Sr. Verdi',
    colorName: 'Verde',
    cssVar: 'var(--char-green)',
    role: 'Hombre de negocios y relaciones públicas',
    bio: 'Conoce a todo el mundo y sabe exactamente qué favores cobrar. Siempre tiene acceso a los lugares más exclusivos, consigue lo imposible y maneja secretos de la élite que lo convierten en un invitado tan indispensable como peligroso.',
    powerName: 'Doble Rumor',
    powerDescription: 'Formula un segundo rumor consecutivo en tu mismo turno dentro de la misma habitación en la que te encuentras.'
  },
  {
    id: 'peacock',
    name: 'Sra. Azulino',
    colorName: 'Azul',
    cssVar: 'var(--char-peacock)',
    role: 'Socialité de alta alcurnia de familia política',
    bio: 'Acostumbrada a dictar las reglas de etiqueta y a mover influencias desde las altas esferas, utiliza su reputación intachable como escudo mientras manipula las situaciones a su favor para que ningún escándalo manche su apellido.',
    powerName: 'Inmunidad Diplomática',
    powerDescription: 'Cuando te pidan mostrar una carta para desmentir un rumor, puedes negarte a enseñarla.'
  },
  {
    id: 'plum',
    name: 'Profesor Moradillo',
    colorName: 'Morado',
    cssVar: 'var(--char-plum)',
    role: 'Multimillonario diseñador de videojuegos y genio tech',
    bio: 'Hizo su fortuna creando mundos virtuales antes de cumplir los treinta. Analítico, calculador y siempre un paso adelante, ve la vida —y las intrigas de la mansión— como un tablero de estrategia donde cada invitado es una pieza más.',
    powerName: 'Algoritmo de Sospecha',
    powerDescription: 'Al iniciar un rumor, elige libremente a cualquier jugador de la mesa para que sea el primero en responder.'
  },
  {
    id: 'rose',
    name: 'Lady Rosa',
    colorName: 'Rosa',
    cssVar: 'var(--char-rose)',
    role: 'Magnate de la moda e ícono de redes sociales',
    bio: 'Construyó un imperio cosmético a base de exclusividad, tendencias y escándalos calculados. Detrás de cada transmisión en vivo y cada sonrisa frente a las cámaras, estudia las debilidades de sus rivales para asegurarse de ser siempre quien controle la narrativa.',
    powerName: 'Rastreo Social',
    powerDescription: 'Tras lanzar los dados en tu turno, puedes ignorar los pasos y moverte directo a cualquier casilla de Intriga libre.'
  },
  {
    id: 'brunette',
    name: 'M. Brunette',
    colorName: 'Café',
    cssVar: 'var(--char-brunette)',
    role: 'Crítico gastronómico y coleccionista de arte',
    bio: 'Una sola reseña suya puede encumbrar o arruinar la reputación de los anfitriones más poderosos. Observador silencioso y de gustos impecables, aprovecha las cenas privadas para escuchar conversaciones ajenas y descubrir los secretos mejor guardados de la élite.',
    powerName: 'Oído Indiscreto',
    powerDescription: 'Cuando un rival formule un rumor, activa tu poder para que ese jugador te muestre en secreto una carta de su mano.'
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