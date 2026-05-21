import { useState, useEffect } from 'react';
import { adminAPI, orderAPI } from '../../services/api';
import { Users, Store, Package, TrendingUp, UserX, ShoppingBag, ClipboardList, DollarSign } from 'lucide-react';

export default function AdminDashboard() {
  const [stats, setStats]       = useState(null);
  const [orderStats, setOrderStats] = useState(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      adminAPI.getDashboard(),
      orderAPI.getAllOrders({ limit: 1 }),
    ]).then(([d, o]) => {
      setStats(d.data.data);
      setOrderStats(o.data.stats);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:'0.75rem' }}>
      {[...Array(8)].map((_,i) => <div key={i} className="skeleton" style={{ height:90, borderRadius:'var(--radius-lg)' }} />)}
    </div>
  );

  const userCards = [
    { icon: Users,      label:'Utilisateurs',    value: stats?.users?.total||0,   sub:`${stats?.users?.new_this_week||0} nouveaux / semaine`, color:'#6366F1', bg:'#EEF2FF' },
    { icon: ShoppingBag,label:'Clients',         value: stats?.users?.clients||0, sub:'comptes clients actifs',  color:'#0EA5E9', bg:'#F0F9FF' },
    { icon: Store,      label:'Vendeurs',         value: stats?.users?.vendors||0, sub:`${stats?.shops?.total||0} boutiques créées`, color:'#F59E0B', bg:'#FFFBEB' },
    { icon: Package,    label:'Produits',         value: stats?.products?.total||0,sub:`${stats?.products?.out_of_stock||0} en rupture`, color:'#22C55E', bg:'#F0FDF4' },
    { icon: ClipboardList,label:'Commandes',     value: orderStats?.total||0,     sub:`${Number(orderStats?.revenue||0).toLocaleString()} FCFA`, color:'#8B5CF6', bg:'#F5F3FF' },
    { icon: UserX,      label:'Comptes inactifs',value: stats?.users?.inactive||0,sub:'désactivés par admin',   color:'#EF4444', bg:'#FFF1F2' },
    { icon: TrendingUp, label:'Suspendus',        value: stats?.users?.suspended||0,sub:'suspensions actives',  color:'#F97316', bg:'#FFF7ED' },
    { icon: DollarSign, label:'Revenus totaux',   value: `${(Number(orderStats?.revenue||0)/1000).toFixed(0)}k`,sub:'FCFA (commandes payées)', color:'#22C55E', bg:'#F0FDF4' },
  ];

  return (
    <div className="fade-in">
      <div style={{ marginBottom:'1.5rem' }}>
        <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.25rem' }}>Dashboard Admin</h1>
        <p style={{ color:'var(--clr-text-muted)', fontSize:'0.875rem' }}>Vue d'ensemble de la plateforme Wahonù</p>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(2, 1fr)', gap:'0.75rem', marginBottom:'1.5rem' }}>
        {userCards.map(({ icon:Icon, label, value, sub, color, bg }) => (
          <div key={label} className="stat-card" style={{ flexDirection:'column', alignItems:'flex-start', padding:'1.1rem' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'0.625rem', width:'100%' }}>
              <div className="stat-icon" style={{ background:bg, width:36, height:36 }}>
                <Icon size={17} color={color} />
              </div>
              <span style={{ fontSize:'0.75rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>{label}</span>
            </div>
            <div className="stat-value" style={{ fontSize:'1.6rem', color }}>{value}</div>
            <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', marginTop:'0.1rem' }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* Répartition paiements */}
      {orderStats && (
        <div className="card" style={{ marginBottom:'1rem' }}>
          <div className="card-header">
            <h3 style={{ fontSize:'0.95rem', fontWeight:700, margin:0 }}>Méthodes de paiement utilisées</h3>
          </div>
          <div className="card-body">
            {[
              { label:'Moov Money',    count: orderStats.moov,    emoji:'🟡', color:'#F59E0B' },
              { label:'MTN MoMo',      count: orderStats.mtn,     emoji:'🟡', color:'#EAB308' },
              { label:'Celtiis Cash',  count: orderStats.celtiis, emoji:'🔵', color:'#3B82F6' },
              { label:'Carte Bancaire',count: orderStats.carte,   emoji:'💳', color:'#6366F1' },
              { label:'Espèces',       count: orderStats.especes, emoji:'💵', color:'#22C55E' },
            ].map(({ label, count, emoji, color }) => {
              const total = parseInt(orderStats.total) || 1;
              const pct   = Math.round((parseInt(count)||0) / total * 100);
              return (
                <div key={label} style={{ marginBottom:'0.75rem' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'0.3rem', fontSize:'0.85rem' }}>
                    <span style={{ fontWeight:600 }}>{emoji} {label}</span>
                    <span style={{ color:'var(--clr-text-muted)' }}>{count||0} ({pct}%)</span>
                  </div>
                  <div style={{ background:'var(--clr-surface-2)', borderRadius:'var(--radius-full)', height:7, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${pct}%`, background:color, borderRadius:'var(--radius-full)', transition:'width 0.8s' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Répartition utilisateurs */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontSize:'0.95rem', fontWeight:700, margin:0 }}>Répartition utilisateurs</h3>
        </div>
        <div className="card-body">
          {[
            { label:'Clients', count: stats?.users?.clients||0, total: stats?.users?.total||1, color:'#0EA5E9' },
            { label:'Vendeurs',count: stats?.users?.vendors||0, total: stats?.users?.total||1, color:'#F59E0B' },
            { label:'Admins',  count: stats?.users?.admins||0,  total: stats?.users?.total||1, color:'#6366F1' },
          ].map(({ label, count, total, color }) => (
            <div key={label} style={{ marginBottom:'0.875rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'0.3rem', fontSize:'0.85rem' }}>
                <span style={{ fontWeight:600 }}>{label}</span>
                <span style={{ color:'var(--clr-text-muted)' }}>{count} ({total > 0 ? Math.round((count/total)*100) : 0}%)</span>
              </div>
              <div style={{ background:'var(--clr-surface-2)', borderRadius:'var(--radius-full)', height:8, overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${total > 0 ? (count/total)*100 : 0}%`, background:color, borderRadius:'var(--radius-full)', transition:'width 0.8s' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
