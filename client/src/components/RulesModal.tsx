import { X, Target, Users, Footprints, MessageSquare, Sparkles, Gavel } from 'lucide-react';
import '../styles/RulesModal.css';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RulesModal({ isOpen, onClose }: RulesModalProps) {
  if (!isOpen) return null;

  return (
    <div className="rules-backdrop" onClick={onClose}>
      <div className="rules-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rules-header">
          <h2 className="rules-title">Manual de Reglas</h2>
          <button
            type="button"
            onClick={onClose}
            className="rules-close-btn"
            aria-label="Cerrar reglas"
          >
            <X size={20} />
          </button>
        </div>

        <div className="rules-body">
          {/* 1. Objetivo */}
          <section className="rules-section">
            <div className="rules-section-header">
              <Target size={18} className="rules-icon--accent" />
              <h3 className="rules-section-title">1. Objetivo del Juego</h3>
            </div>
            <ul className="rules-bullets">
              <li>
                Descubre los tres elementos ocultos dentro del <span className="rules-highlight">sobre confidencial</span>:
                <span className="rules-highlight"> quién</span> cometió el crimen, <span className="rules-highlight">con qué</span> arma y <span className="rules-highlight">dónde</span> ocurrió.
              </li>
              <li>
                Las pistas restantes se reparten en secreto entre los jugadores. Lleva el registro <span className="rules-highlight">100 % manual</span> en tu <span className="rules-highlight">Bloc de Notas</span> (no se rellena automáticamente) para ir descartando cartas hasta deducir la solución.
              </li>
            </ul>
          </section>

          {/* 2. Preparación y Orden */}
          <section className="rules-section">
            <div className="rules-section-header">
              <Users size={18} className="rules-icon--accent" />
              <h3 className="rules-section-title">2. Personajes, Poderes y Turnos</h3>
            </div>
            <ul className="rules-bullets">
              <li>
                En el tablero siempre están presentes los <span className="rules-highlight">8 sospechosos</span>, incluso si hay menos jugadores en la sala. Cada personaje cuenta con un <span className="rules-highlight">poder único</span> activable una vez por partida (podrás consultar cada poder y biografía en el lobby).
              </li>
              <li>
                Tras votar el escenario, todos lanzan sus dados al mismo tiempo: el orden circular de turnos se define de <span className="rules-highlight">mayor a menor</span> puntaje.
              </li>
            </ul>
          </section>

          {/* 3. Movimiento */}
          <section className="rules-section">
            <div className="rules-section-header">
              <Footprints size={18} className="rules-icon--success" />
              <h3 className="rules-section-title">3. Movimiento por el Tablero</h3>
            </div>
            <ul className="rules-bullets">
              <li>
                En tu turno, lanza los dados y desplázate por los pasillos. Debes <span className="rules-highlight">agotar todos tus pasos</span> salvo en dos casos:
              </li>
              <li>
                <span className="rules-highlight">Casilla de Intriga (?):</span> Puedes detenerte en ella y sacrificar movimientos sobrantes para robar una carta de Intriga.
              </li>
              <li>
                <span className="rules-highlight">Entrar a una habitación:</span> Solo puedes sacrificar pasos sobrantes si entras a una sala <span className="rules-highlight">vacía</span> para iniciar un rumor (o al entrar a la <span className="rules-highlight">Piscina</span> para acusar). Si entras a una habitación ocupada, tu movimiento termina allí y no podrás iniciar rumor.
              </li>
            </ul>
          </section>

          {/* 4. Rumores */}
          <section className="rules-section">
            <div className="rules-section-header">
              <MessageSquare size={18} className="rules-icon--accent" />
              <h3 className="rules-section-title">4. Rumores y Pistas</h3>
            </div>
            <ul className="rules-bullets">
              <li>
                Dentro de una habitación libre, nombra un <span className="rules-highlight">sospechoso</span>, un <span className="rules-highlight">arma</span> y la <span className="rules-highlight">habitación actual</span>.
              </li>
              <li>
                La ficha del sospechoso nombrado viaja a esa habitación (si es un jugador activo se queda allí; si no tiene jugador o está eliminado, vuelve a su inicio al acabar el turno).
              </li>
              <li>
                Quienes tengan alguna carta nombrada disponen de unos segundos para enseñarla en secreto (la sala verá quién mostró carta, pero no cuál; deberás anotarla manualmente en tu bloc). Si se agota el tiempo, el sistema mostrará una automáticamente.
              </li>
            </ul>
          </section>

          {/* 5. Cartas de Intriga */}
          <section className="rules-section">
            <div className="rules-section-header">
              <Sparkles size={18} className="rules-icon--intrigue" />
              <h3 className="rules-section-title">5. Mazo de Intriga (26 Cartas)</h3>
            </div>
            <ul className="rules-bullets">
              <li>
                Robas una carta eligiendo de un abanico boca abajo cuando sacas el <span className="rules-highlight">símbolo de intriga</span> en los dados, te detienes en una <span className="rules-highlight">casilla de intriga</span> o te mencionan en un <span className="rules-highlight">rumor</span>.
              </li>
              <li>
                <span className="rules-highlight">18 Cartas de Acción:</span> Se guardan en tu mano privada y se activan en su ventana correspondiente (turnos extra, +6 pasos, teletransporte, anular rumores, espiar cartas, etc.).
              </li>
              <li>
                <span className="rules-highlight">8 Cartas de Tiempo:</span> Se revelan al instante en el centro para toda la sala. Quien robe la <span className="rules-highlight">8.ª carta de Tiempo</span> queda eliminado. El mazo de 26 cartas no se vuelve a barajar.
              </li>
            </ul>
          </section>

          {/* 6. Acusación Final */}
          <section className="rules-section">
            <div className="rules-section-header">
              <Gavel size={18} className="rules-icon--time" />
              <h3 className="rules-section-title">6. La Piscina y Acusación Final</h3>
            </div>
            <ul className="rules-bullets">
              <li>
                Cada escenario cuenta con una <span className="rules-highlight">Piscina</span> (ubicada en un punto clave del mapa). No sirve como atajo ni para rumores: <span className="rules-highlight">todo jugador que entre en ella debe realizar su acusación final obligatoriamente</span>.
              </li>
              <li>
                Al acusar, el sistema contrasta tus tres elecciones directamente contra el sobre confidencial: <span className="rules-highlight">si aciertas, ganas la partida inmediatamente</span>.
              </li>
              <li>
                <span className="rules-highlight">Si fallas (o sacas la 8.ª de Tiempo):</span> Quedas eliminado (no puedes moverte ni ganar y tus intrigas sin usar se descartan), pero <span className="rules-highlight">conservas tus pistas en privado</span> y sigues respondiendo cuando te nombren en rumores.
              </li>
            </ul>
          </section>
        </div>

        <div className="rules-footer">
          <button type="button" onClick={onClose} className="rules-confirm-btn">
            ¡Entendido, a jugar!
          </button>
        </div>
      </div>
    </div>
  );
}