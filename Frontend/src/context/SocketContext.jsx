import { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user }           = useAuth();
  const socketRef          = useRef(null);
  const [connected, setConnected]     = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [totalUnread, setTotalUnread] = useState(0);
  const listenersRef = useRef({});

  useEffect(() => {
    if (!user) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      setConnected(false);
      return;
    }

    const token = localStorage.getItem('wahonu_token');
    if (!token) return;

    const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      setConnected(true);
      console.log('🔌 Socket connecté');
    });
    socket.on('disconnect', () => {
      setConnected(false);
    });
    socket.on('user:online',  ({ userId }) => setOnlineUsers(p => new Set([...p, userId])));
    socket.on('user:offline', ({ userId }) => setOnlineUsers(p => { const n = new Set(p); n.delete(userId); return n; }));

    // Mise à jour pastille non-lus
    socket.on('notification:message', () => {
      setTotalUnread(p => p + 1);
    });
    socket.on('messages:read', () => {
      // Re-fetch depuis l'API pour avoir le vrai total
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user]);

  const on = useCallback((event, handler) => {
    socketRef.current?.on(event, handler);
    return () => socketRef.current?.off(event, handler);
  }, []);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  const joinConversation  = useCallback((id) => emit('conversation:join',  { conversationId: id }), [emit]);
  const leaveConversation = useCallback((id) => emit('conversation:leave', { conversationId: id }), [emit]);
  const sendMessage       = useCallback((conversationId, content) => emit('message:send', { conversationId, content }), [emit]);
  const startTyping       = useCallback((id) => emit('typing:start', { conversationId: id }), [emit]);
  const stopTyping        = useCallback((id) => emit('typing:stop',  { conversationId: id }), [emit]);
  const markRead          = useCallback((id) => emit('messages:read', { conversationId: id }), [emit]);

  const isOnline = useCallback((userId) => onlineUsers.has(userId), [onlineUsers]);

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current, connected,
      on, emit,
      joinConversation, leaveConversation,
      sendMessage, startTyping, stopTyping, markRead,
      isOnline, totalUnread, setTotalUnread,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
