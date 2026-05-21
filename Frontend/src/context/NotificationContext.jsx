import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { notificationAPI } from '../services/api';
import { useAuth } from './AuthContext';
import { useSocket } from './SocketContext';

const NotificationContext = createContext(null);

export const NotificationProvider = ({ children }) => {
  const { user }  = useAuth();
  const { on }    = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount]     = useState(0);
  const [loading, setLoading]             = useState(false);

  const fetchUnread = useCallback(async () => {
    if (!user) return;
    try {
      const r = await notificationAPI.getUnread();
      setUnreadCount(r.data.data.count);
    } catch {}
  }, [user]);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const r = await notificationAPI.getAll({ limit: 30 });
      setNotifications(r.data.data);
      setUnreadCount(r.data.unread_count);
    } catch {} finally { setLoading(false); }
  }, [user]);

  // Charger le count au démarrage
  useEffect(() => { fetchUnread(); }, [fetchUnread]);

  // Écouter les nouvelles notifications via Socket
  useEffect(() => {
    const off = on('notification:new', (notif) => {
      setNotifications(prev => [notif, ...prev]);
      setUnreadCount(p => p + 1);
    });
    return off;
  }, [on]);

  const markRead = useCallback(async (id) => {
    try {
      await notificationAPI.markRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      setUnreadCount(p => Math.max(0, p - 1));
    } catch {}
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await notificationAPI.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {}
  }, []);

  const deleteNotif = useCallback(async (id) => {
    const notif = notifications.find(n => n.id === id);
    try {
      await notificationAPI.delete(id);
      setNotifications(prev => prev.filter(n => n.id !== id));
      if (notif && !notif.is_read) setUnreadCount(p => Math.max(0, p - 1));
    } catch {}
  }, [notifications]);

  const clearAll = useCallback(async () => {
    try {
      await notificationAPI.clearAll();
      setNotifications([]);
      setUnreadCount(0);
    } catch {}
  }, []);

  return (
    <NotificationContext.Provider value={{
      notifications, unreadCount, loading,
      fetchAll, fetchUnread, markRead, markAllRead, deleteNotif, clearAll,
    }}>
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const ctx = useContext(NotificationContext);
  if (!ctx) throw new Error('useNotifications must be used within NotificationProvider');
  return ctx;
};
