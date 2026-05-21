import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Trash2, CheckCheck, X } from 'lucide-react';
import { useNotifications } from '../../context/NotificationContext';

const TYPE_ICON = {
  new_order:        '🛒',
  order_confirmed:  '✅',
  order_shipped:    '🚚',
  order_delivered:  '📦',
  order_cancelled:  '❌',
  new_message:      '💬',
  new_product:      '🆕',
  account_suspended:'⚠️',
  account_activated:'✅',
  shop_suspended:   '⚠️',
};

export default function NotificationBell() {
  const { notifications, unreadCount, loading, fetchAll, markRead, markAllRead, deleteNotif, clearAll } = useNotifications();
  const [open, setOpen]   = useState(false);
  const [fetched, setFetched] = useState(false);
  const navigate          = useNavigate();
  const ref               = useRef(null);

  // Fermer au clic extérieur
  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen = () => {
    setOpen(p => !p);
    if (!fetched) { fetchAll(); setFetched(true); }
  };

  const handleClick = async (notif) => {
    if (!notif.is_read) await markRead(notif.id);
    setOpen(false);
    if (notif.link) navigate(notif.link);
  };

  const timeAgo = (date) => {
    const diff = Math.floor((Date.now() - new Date(date)) / 1000);
    if (diff < 60)     return 'À l\'instant';
    if (diff < 3600)   return `il y a ${Math.floor(diff/60)} min`;
    if (diff < 86400)  return `il y a ${Math.floor(diff/3600)}h`;
    return new Date(date).toLocaleDateString('fr-FR', { day:'numeric', month:'short' });
  };

  return (
    <div ref={ref} style={{ position:'relative' }}>
      {/* Bouton cloche */}
      <button onClick={handleOpen} style={{ position:'relative', width:38, height:38, borderRadius:'var(--radius-md)', border:'1px solid var(--clr-border)', background: open ? 'var(--clr-primary-light)' : 'var(--clr-surface)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color: open ? 'var(--clr-primary)' : 'var(--clr-text-secondary)', transition:'all 0.2s' }}>
        <Bell size={17} />
        {unreadCount > 0 && (
          <span style={{ position:'absolute', top:-5, right:-5, minWidth:18, height:18, borderRadius:999, background:'#EF4444', color:'#fff', fontSize:'0.62rem', fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center', padding:'0 3px', border:'2px solid var(--clr-surface)' }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div style={{ position:'absolute', top:'calc(100% + 8px)', right:0, width:340, maxHeight:480, background:'var(--clr-surface)', borderRadius:'var(--radius-xl)', border:'1px solid var(--clr-border)', boxShadow:'var(--shadow-lg)', zIndex:500, display:'flex', flexDirection:'column', overflow:'hidden', animation:'fadeIn 0.15s ease' }}>
          {/* Header */}
          <div style={{ padding:'0.875rem 1rem', borderBottom:'1px solid var(--clr-border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
            <div>
              <span style={{ fontWeight:700, fontSize:'0.9rem' }}>Notifications</span>
              {unreadCount > 0 && (
                <span style={{ marginLeft:'0.5rem', background:'var(--clr-primary-light)', color:'var(--clr-primary)', fontSize:'0.7rem', fontWeight:700, padding:'1px 7px', borderRadius:999 }}>
                  {unreadCount} nouvelle{unreadCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div style={{ display:'flex', gap:'0.25rem' }}>
              {unreadCount > 0 && (
                <button onClick={markAllRead} title="Tout marquer comme lu" style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)', padding:'4px', borderRadius:6, display:'flex' }}>
                  <CheckCheck size={15}/>
                </button>
              )}
              {notifications.length > 0 && (
                <button onClick={clearAll} title="Tout supprimer" style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)', padding:'4px', borderRadius:6, display:'flex' }}>
                  <Trash2 size={15}/>
                </button>
              )}
            </div>
          </div>

          {/* Liste */}
          <div style={{ overflowY:'auto', flex:1 }}>
            {loading ? (
              <div style={{ padding:'1rem', display:'flex', flexDirection:'column', gap:'0.5rem' }}>
                {[...Array(3)].map((_,i) => <div key={i} className="skeleton" style={{ height:52, borderRadius:'var(--radius-md)' }}/>)}
              </div>
            ) : notifications.length === 0 ? (
              <div style={{ padding:'2.5rem 1rem', textAlign:'center', color:'var(--clr-text-muted)' }}>
                <Bell size={28} style={{ opacity:0.25, margin:'0 auto 0.75rem', display:'block' }}/>
                <p style={{ fontSize:'0.85rem' }}>Aucune notification</p>
              </div>
            ) : (
              notifications.map(notif => (
                <div key={notif.id}
                  style={{ display:'flex', gap:'0.75rem', padding:'0.75rem 1rem', background: notif.is_read ? 'transparent' : 'var(--clr-primary-light)', cursor:'pointer', transition:'background 0.15s', borderBottom:'1px solid var(--clr-border)', position:'relative' }}
                  onClick={() => handleClick(notif)}
                >
                  {/* Icône */}
                  <div style={{ width:36, height:36, borderRadius:'50%', background: notif.is_read ? 'var(--clr-surface-2)' : 'var(--clr-primary-light)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.1rem', flexShrink:0, border:`1px solid ${notif.is_read ? 'var(--clr-border)' : 'rgba(255,107,53,0.2)'}` }}>
                    {TYPE_ICON[notif.type] || '🔔'}
                  </div>
                  {/* Contenu */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight: notif.is_read ? 500 : 700, fontSize:'0.82rem', color:'var(--clr-text)', marginBottom:'2px', lineHeight:1.3 }}>
                      {notif.title}
                    </div>
                    {notif.body && (
                      <div style={{ fontSize:'0.75rem', color:'var(--clr-text-secondary)', lineHeight:1.4, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                        {notif.body}
                      </div>
                    )}
                    <div style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)', marginTop:3 }}>
                      {timeAgo(notif.created_at)}
                    </div>
                  </div>
                  {/* Bouton supprimer */}
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteNotif(notif.id); }}
                    style={{ position:'absolute', top:8, right:8, background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)', padding:'2px', borderRadius:4, opacity:0.5, display:'flex' }}
                  >
                    <X size={12}/>
                  </button>
                  {/* Point non-lu */}
                  {!notif.is_read && (
                    <div style={{ position:'absolute', top:'50%', right:24, transform:'translateY(-50%)', width:7, height:7, borderRadius:'50%', background:'var(--clr-primary)', flexShrink:0 }}/>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{ padding:'0.625rem', borderTop:'1px solid var(--clr-border)', textAlign:'center' }}>
              <button onClick={() => { navigate('/notifications'); setOpen(false); }} style={{ background:'none', border:'none', cursor:'pointer', fontSize:'0.8rem', color:'var(--clr-primary)', fontWeight:600 }}>
                Voir toutes les notifications →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
