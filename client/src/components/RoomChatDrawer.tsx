import { useState, useMemo, useRef, useEffect } from 'react';
import { MessageSquare, ScrollText, Send, X } from 'lucide-react';
import type { ChatMessage } from '../hooks/useGameEngine';
import '../styles/RoomChatDrawer.css';

export type ChatTab = 'chat' | 'events';

export interface RoomChatDrawerProps {
  messages: ChatMessage[];
  chatInput: string;
  onChatInputChange: (value: string) => void;
  onSendChat: (e: React.FormEvent) => void;
  onClose: () => void;
  isClosing?: boolean;
  playerLabel: string;
}

export function RoomChatDrawer({
  messages,
  chatInput,
  onChatInputChange,
  onSendChat,
  onClose,
  isClosing = false,
  playerLabel
}: RoomChatDrawerProps) {
  const [activeTab, setActiveTab] = useState<ChatTab>('chat');
  const [lastSeenEventCount, setLastSeenEventCount] = useState(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  const chatMessages = useMemo(
    () => messages.filter((m) => !m.system),
    [messages]
  );

  const eventMessages = useMemo(
    () => messages.filter((m) => Boolean(m.system)),
    [messages]
  );

  const unreadEvents = Math.max(0, eventMessages.length - lastSeenEventCount);

  useEffect(() => {
    if (activeTab === 'events') {
      setLastSeenEventCount(eventMessages.length);
    }
  }, [activeTab, eventMessages.length]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [activeTab, chatMessages.length, eventMessages.length]);

  const visibleMessages = activeTab === 'chat' ? chatMessages : eventMessages;

  return (
    <div
      className={`game-drawer game-drawer--chat room-chat-drawer ${isClosing ? 'game-drawer--closing' : ''
        }`}
      role="region"
      aria-label="Chat y eventos de sala"
    >
      <div className="game-drawer-header room-chat-header">
        <h2 className="game-drawer-title">Sala</h2>
        <button
          type="button"
          className="game-drawer-close"
          onClick={onClose}
          aria-label="Cerrar chat y eventos"
        >
          <X size={18} />
        </button>
      </div>

      <div className="room-chat-tabs" role="tablist" aria-label="Secciones de sala">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'chat'}
          className={`room-chat-tab ${activeTab === 'chat' ? 'room-chat-tab--active' : ''
            }`}
          onClick={() => setActiveTab('chat')}
        >
          <MessageSquare size={14} />
          <span>Chat</span>
          <span className="room-chat-badge">{chatMessages.length}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'events'}
          className={`room-chat-tab ${activeTab === 'events' ? 'room-chat-tab--active' : ''
            }`}
          onClick={() => setActiveTab('events')}
        >
          <ScrollText size={14} />
          <span>Eventos</span>
          {unreadEvents > 0 && activeTab !== 'events' ? (
            <span className="room-chat-badge room-chat-badge--alert">
              +{unreadEvents}
            </span>
          ) : (
            <span className="room-chat-badge">{eventMessages.length}</span>
          )}
        </button>
      </div>

      <div ref={listRef} className="chat-messages room-chat-list">
        {visibleMessages.length === 0 ? (
          <p className="room-chat-empty">
            {activeTab === 'chat'
              ? 'Aún no hay mensajes en el chat.'
              : 'No hay eventos registrados todavía.'}
          </p>
        ) : (
          visibleMessages.map((m) => (
            <div
              key={m.id}
              className={`chat-msg ${m.system ? 'chat-msg--system room-event-item' : 'room-chat-bubble'
                }`}
            >
              {m.system ? (
                <span>{m.text}</span>
              ) : (
                <>
                  <strong className="room-chat-sender">{m.sender}: </strong>
                  <span>{m.text}</span>
                </>
              )}
            </div>
          ))
        )}
      </div>

      {activeTab === 'chat' && (
        <form className="chat-form" onSubmit={onSendChat}>
          <input
            type="text"
            value={chatInput}
            onChange={(e) => onChatInputChange(e.target.value)}
            placeholder={`Escribir como ${playerLabel}...`}
            className="chat-input"
            maxLength={140}
          />
          <button type="submit" className="chat-send-btn" aria-label="Enviar">
            <Send size={16} />
          </button>
        </form>
      )}
    </div>
  );
}