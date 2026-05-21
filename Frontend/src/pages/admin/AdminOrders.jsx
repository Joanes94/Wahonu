import { useState, useEffect } from 'react';
import { orderAPI } from '../../services/api';
import { Package, ChevronDown, ChevronUp, TrendingUp } from 'lucide-react';

const STATUS_CONFIG = {
  pending:   { label:'En attente',   badge:'badge-warning' },
  confirmed: { label:'Confirmée',    badge:'badge-info'    },
  shipped:   { label:'En livraison', badge:'badge-primary' },
  delivered: { label:'Livrée',       badge:'badge-success' },
  cancelled: { label:'Annulée',      badge:'badge-neutral' },
};
const PAYMENT_LABELS = {
  moov_money:'Moov Money', mtn_momo:'MTN MoMo', celtiis_cash:'Celtiis Cash',
  carte_bancaire:'Carte', especes:'Espèces',
};
const PAYMENT_EMOJI = {
  moov_money:'🟡', mtn_momo:'🟡', celtiis_cash:'🔵',
  carte_bancaire:'💳', especes:'💵',
};

export default function AdminOrders() {
  const [orders, setOrders]   = useState([]);
  const [stats, setStats]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatus] = useState('');
  const [pmFilter, setPm]     = useState('');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    orderAPI.getAllOrders({ status: statusFilter||undefined, payment_method: pmFilter||undefined })
      .then(r => { setOrders(r.data.data); setStats(r.data.stats); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [statusFilter, pmFilter]);

  return (
    <div className="fade-in">
      <div style={{ marginBottom:'1.25rem' }}>
        <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.75rem' }}>Toutes les commandes</h1>

        {/* Stats paiement */}
        {stats && (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(120px,1fr))', gap:'0.5rem', marginBottom:'1rem' }}>
            {[
              { label:'Total', value: stats.total,   color:'var(--clr-text)', bg:'var(--clr-surface-2)' },
              { label:'Revenus', value: `${(Number(stats.revenue||0)/1000).toFixed(0)}k F`, color:'#22C55E', bg:'#F0FDF4' },
              { label:'Moov',    value: stats.moov,    color:'#F59E0B', bg:'#FFFBEB', emoji:'🟡' },
              { label:'MTN',     value: stats.mtn,     color:'#EAB308', bg:'#FEFCE8', emoji:'🟡' },
              { label:'Celtiis', value: stats.celtiis, color:'#3B82F6', bg:'#EFF6FF', emoji:'🔵' },
              { label:'Carte',   value: stats.carte,   color:'#6366F1', bg:'#EEF2FF', emoji:'💳' },
              { label:'Espèces', value: stats.especes, color:'#22C55E', bg:'#F0FDF4', emoji:'💵' },
            ].map(s => (
              <div key={s.label} style={{ padding:'0.625rem 0.75rem', background: s.bg, borderRadius:'var(--radius-md)', border:'1px solid var(--clr-border)' }}>
                <div style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)', marginBottom:'0.2rem' }}>{s.emoji} {s.label}</div>
                <div style={{ fontWeight:800, color: s.color, fontFamily:'var(--font-mono)', fontSize:'0.95rem' }}>{s.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filtres */}
      <div style={{ display:'flex', gap:'0.625rem', marginBottom:'1rem', flexWrap:'wrap' }}>
        <select value={statusFilter} onChange={e => setStatus(e.target.value)} className="form-select" style={{ width:'auto', minWidth:150, fontSize:'0.85rem' }}>
          <option value="">Tous statuts</option>
          {Object.entries(STATUS_CONFIG).map(([v,c]) => <option key={v} value={v}>{c.label}</option>)}
        </select>
        <select value={pmFilter} onChange={e => setPm(e.target.value)} className="form-select" style={{ width:'auto', minWidth:150, fontSize:'0.85rem' }}>
          <option value="">Tous paiements</option>
          {Object.entries(PAYMENT_LABELS).map(([v,l]) => <option key={v} value={v}>{PAYMENT_EMOJI[v]} {l}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
          {[...Array(6)].map((_,i) => <div key={i} className="skeleton" style={{ height:64, borderRadius:'var(--radius-md)' }}/>)}
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Package/></div>
          <h3>Aucune commande</h3>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
          {orders.map(order => {
            const cfg    = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
            const isOpen = expanded === order.id;
            return (
              <div key={order.id} style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-md)', border:`1.5px solid ${isOpen?'var(--clr-primary)':'var(--clr-border)'}`, overflow:'hidden' }}>
                <div onClick={() => setExpanded(isOpen ? null : order.id)} style={{ padding:'0.75rem 1rem', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.75rem' }}>
                  <span style={{ fontSize:'1.1rem' }}>{PAYMENT_EMOJI[order.payment_method]}</span>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', gap:'0.5rem', alignItems:'center', flexWrap:'wrap' }}>
                      <span style={{ fontWeight:700, fontSize:'0.82rem', fontFamily:'var(--font-mono)' }}>#{order.reference}</span>
                      <span className={`badge ${cfg.badge}`} style={{ fontSize:'0.62rem' }}>{cfg.label}</span>
                    </div>
                    <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>
                      {order.client_name} · {order.shop_name} · {new Date(order.created_at).toLocaleDateString('fr-FR')}
                    </div>
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontWeight:800, fontFamily:'var(--font-mono)', fontSize:'0.9rem', color:'var(--clr-primary)' }}>{Number(order.total).toLocaleString()}</div>
                    <div style={{ fontSize:'0.65rem', color:'var(--clr-text-muted)' }}>FCFA</div>
                  </div>
                  {isOpen ? <ChevronUp size={14}/> : <ChevronDown size={14}/>}
                </div>
                {isOpen && (
                  <div style={{ borderTop:'1px solid var(--clr-border)', padding:'0.875rem', background:'var(--clr-surface-2)', display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.5rem', fontSize:'0.8rem' }}>
                    {[
                      { label:'Client',      value: order.client_name },
                      { label:'Boutique',    value: order.shop_name   },
                      { label:'Paiement',    value: PAYMENT_LABELS[order.payment_method] },
                      { label:'Transaction', value: order.transaction_ref, mono:true },
                      { label:'Livraison',   value: order.delivery_city  },
                      { label:'Payé le',     value: order.paid_at ? new Date(order.paid_at).toLocaleDateString('fr-FR') : '—' },
                    ].map(({ label, value, mono }) => (
                      <div key={label} style={{ padding:'0.5rem 0.75rem', background:'var(--clr-surface)', borderRadius:'var(--radius-sm)', border:'1px solid var(--clr-border)' }}>
                        <div style={{ fontSize:'0.65rem', color:'var(--clr-text-muted)' }}>{label}</div>
                        <div style={{ fontWeight:600, fontFamily: mono?'var(--font-mono)':'inherit', fontSize:'0.82rem' }}>{value}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
