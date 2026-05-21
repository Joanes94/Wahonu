import { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useNotifications } from '../context/NotificationContext';
import { Bell, Trash2, CheckCheck, ArrowLeft, ShoppingBag } from 'lucide-react';

const TYPE_ICON = {
  new_order:'🛒', order_confirmed:'✅', order_shipped:'🚚',
  order_delivered:'📦', order_cancelled:'❌', new_message:'💬',
  account_suspended:'⚠️', account_activated:'✅', shop_suspended:'⚠️',
};
const TYPE_COLOR = {
  new_order:'#F59E0B', order_confirmed:'#22C55E', order_shipped:'#3B82F6',
  order_delivered:'#8B5CF6', order_cancelled:'#EF4444', new_message:'#FF6B35',
  account_suspended:'#EF4444', account_activated:'#22C55E', shop_suspended:'#F97316',
};

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, fetchAll, markRead, markAllRead, deleteNotif, clearAll } = useNotifications();
  const navigate = useNavigate();

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const timeAgo = (date) => {
    const diff = Math.floor((Date.now() - new Date(date)) / 1000);
    if (diff < 60)    return 'À l\'instant';
    if (diff < 3600)  return `il y a ${Math.floor(diff/60)} min`;
    if (diff < 86400) return `il y a ${Math.floor(diff/3600)}h`;
    if (diff < 604800)return `il y a ${Math.floor(diff/86400)}j`;
    return new Date(date).toLocaleDateString('fr-FR', { day:'numeric', month:'long' });
  };

  const handleClick = async (notif) => {
    if (!notif.is_read) await markRead(notif.id);
    if (notif.link) navigate(notif.link);
  };

  // Grouper par date
  const grouped = notifications.reduce((acc, notif) => {
    const day = new Date(notif.created_at).toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' });
    if (!acc[day]) acc[day] = [];
    acc[day].push(notif);
    return acc;
  }, {});

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      {/* Header */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', height:60, display:'flex', alignItems:'center' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
            <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.5rem', textDecoration:'none' }}>
              <div style={{ width:30, height:30, borderRadius:8, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <ShoppingBag size={15} color="#fff"/>
              </div>
              <span style={{ fontWeight:800, fontSize:'1rem', color:'var(--clr-text)' }}>Wahonù</span>
            </Link>
            <span style={{ color:'var(--clr-border)' }}>|</span>
            <Bell size={16} color="var(--clr-text-secondary)"/>
            <span style={{ fontWeight:700, fontSize:'0.9rem' }}>Notifications</span>
            {unreadCount > 0 && (
              <span style={{ background:'#EF4444', color:'#fff', fontSize:'0.7rem', fontWeight:800, padding:'2px 7px', borderRadius:999 }}>
                {unreadCount}
              </span>
            )}
          </div>
          <Link to="/" style={{ fontSize:'0.8rem', color:'var(--clr-text-secondary)', textDecoration:'none', display:'flex', alignItems:'center', gap:'0.3rem' }}>
            <ArrowLeft size={14}/> Retour
          </Link>
        </div>
      </div>

      <div className="container" style={{ padding:'1.5rem 1rem', maxWidth:640 }}>
        {/* Actions */}
        {notifications.length > 0 && (
          <div style={{ display:'flex', gap:'0.625rem', marginBottom:'1.25rem', justifyContent:'flex-end' }}>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="btn btn-ghost btn-sm">
                <CheckCheck size={14}/> Tout marquer lu
              </button>
            )}
            <button onClick={clearAll} className="btn btn-sm" style={{ background:'#FEE2E2', color:'#DC2626', border:'none' }}>
              <Trash2 size={14}/> Tout effacer
            </button>
          </div>
        )}

        {/* Liste groupée */}
        {loading ? (
          <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
            {[...Array(6)].map((_,i) => <div key={i} className="skeleton" style={{ height:72, borderRadius:'var(--radius-lg)' }}/>)}
          </div>
        ) : notifications.length === 0 ? (
          <div style={{ textAlign:'center', padding:'4rem 1rem' }}>
            <div style={{ width:80, height:80, borderRadius:'50%', background:'var(--clr-surface-2)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.25rem', border:'2px solid var(--clr-border)' }}>
              <Bell size={32} style={{ opacity:0.25 }}/>
            </div>
            <h3 style={{ marginBottom:'0.5rem' }}>Aucune notification</h3>
            <p style={{ color:'var(--clr-text-muted)', fontSize:'0.875rem' }}>Vous verrez ici les alertes commandes, messages et infos de votre compte.</p>
          </div>
        ) : (
          Object.entries(grouped).map(([day, notifs]) => (
            <div key={day} style={{ marginBottom:'1.5rem' }}>
              <div style={{ fontSize:'0.75rem', fontWeight:600, color:'var(--clr-text-muted)', textTransform:'uppercase', letterSpacing:'0.06em', marginBottom:'0.625rem', paddingLeft:'0.25rem' }}>
                {day}
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:'0.375rem' }}>
                {notifs.map(notif => (
                  <div key={notif.id}
                    onClick={() => handleClick(notif)}
                    style={{ display:'flex', gap:'0.875rem', padding:'0.875rem 1rem', background: notif.is_read ? 'var(--clr-surface)' : 'var(--clr-primary-light)', borderRadius:'var(--radius-lg)', border:`1px solid ${notif.is_read ? 'var(--clr-border)' : 'rgba(255,107,53,0.2)'}`, cursor: notif.link ? 'pointer' : 'default', transition:'all 0.15s', position:'relative' }}
                  >
                    {/* Icône colorée */}
                    <div style={{ width:44, height:44, borderRadius:'50%', background:`${TYPE_COLOR[notif.type] || '#6B7280'}18`, border:`1.5px solid ${TYPE_COLOR[notif.type] || 'var(--clr-border)'}30`, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.25rem', flexShrink:0 }}>
                      {TYPE_ICON[notif.type] || '🔔'}
                    </div>
                    {/* Texte */}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight: notif.is_read ? 500 : 700, fontSize:'0.875rem', marginBottom:'0.2rem', color:'var(--clr-text)' }}>
                        {notif.title}
                      </div>
                      {notif.body && (
                        <div style={{ fontSize:'0.8rem', color:'var(--clr-text-secondary)', lineHeight:1.5 }}>
                          {notif.body}
                        </div>
                      )}
                      <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', marginTop:'0.25rem' }}>
                        {timeAgo(notif.created_at)}
                      </div>
                    </div>
                    {/* Actions */}
                    <div style={{ display:'flex', flexDirection:'column', gap:'0.25rem', alignItems:'flex-end', flexShrink:0 }}>
                      {!notif.is_read && (
                        <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--clr-primary)' }}/>
                      )}
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteNotif(notif.id); }}
                        style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)', padding:'2px', borderRadius:4, display:'flex', opacity:0.6 }}
                      >
                        <Trash2 size={13}/>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
