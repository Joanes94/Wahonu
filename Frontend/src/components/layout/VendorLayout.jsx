import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LayoutDashboard, Store, Package, User, LogOut, Menu, ShoppingBag, ClipboardList } from 'lucide-react';
import MessageIcon       from './MessageIcon';
import NotificationBell  from './NotificationBell';

const navItems = [
  { to:'/vendor',           icon:LayoutDashboard, label:'Tableau de bord', end:true },
  { to:'/vendor/shops',     icon:Store,           label:'Mes boutiques'          },
  { to:'/vendor/products',  icon:Package,         label:'Mes produits'           },
  { to:'/vendor/orders',    icon:ClipboardList,   label:'Commandes'              },
  { to:'/vendor/profile',   icon:User,            label:'Mon profil'             },
];

export default function VendorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const initials = user?.full_name?.split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2) || 'V';

  return (
    <div className="dashboard-layout">
      {sidebarOpen && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.5)', zIndex:199 }} onClick={() => setSidebarOpen(false)}/>
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div style={{ width:36, height:36, borderRadius:10, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <ShoppingBag size={18} color="#fff"/>
          </div>
          <div>
            <div className="sidebar-logo-text">Wahonù</div>
            <div className="sidebar-logo-sub">Espace Vendeur</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section">
            <div className="sidebar-section-label">Navigation</div>
            {navItems.map(({ to, icon:Icon, label, end }) => (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={18}/>{label}
              </NavLink>
            ))}
          </div>
        </nav>

        <div style={{ padding:'1rem', borderTop:'1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'0.75rem' }}>
            <div className="avatar avatar-sm" style={{ fontSize:'0.65rem', flexShrink:0 }}>{initials}</div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ color:'rgba(255,255,255,0.9)', fontSize:'0.8rem', fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.full_name}</div>
              <div style={{ color:'rgba(255,255,255,0.4)', fontSize:'0.7rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.email}</div>
            </div>
          </div>
          <button onClick={async () => { await logout(); navigate('/login'); }}
            style={{ width:'100%', display:'flex', alignItems:'center', gap:'0.5rem', padding:'0.5rem 0.75rem', borderRadius:'var(--radius-md)', background:'rgba(239,68,68,0.12)', color:'#FCA5A5', border:'none', fontSize:'0.8rem', fontWeight:600, cursor:'pointer' }}>
            <LogOut size={15}/> Déconnexion
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="topbar">
          <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
            <button onClick={() => setSidebarOpen(true)} style={{ display:'none', background:'none', border:'none', padding:'0.25rem', cursor:'pointer' }} className="mobile-menu-btn">
              <Menu size={22}/>
            </button>
            <h2 style={{ fontSize:'1rem', fontWeight:700, color:'var(--clr-text)' }}>Espace Vendeur</h2>
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <NotificationBell/>
            <MessageIcon/>
            <div className="avatar avatar-sm">{initials}</div>
          </div>
        </header>
        <main className="dashboard-content"><Outlet/></main>
      </div>

      <style>{`@media (max-width: 768px) { .mobile-menu-btn { display: flex !important; } }`}</style>
    </div>
  );
}
