import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { orderAPI } from '../../services/api';
import { ShoppingBag, ArrowLeft, Package, ChevronDown, ChevronUp } from 'lucide-react';

const STATUS_CONFIG = {
  pending:   { label:'En attente',  badge:'badge-warning', emoji:'⏳' },
  confirmed: { label:'Confirmée',   badge:'badge-info',    emoji:'✅' },
  shipped:   { label:'En livraison',badge:'badge-primary', emoji:'🚚' },
  delivered: { label:'Livrée',      badge:'badge-success', emoji:'📦' },
  cancelled: { label:'Annulée',     badge:'badge-neutral', emoji:'❌' },
};
const PAYMENT_LABELS = {
  moov_money:'Moov Money', mtn_momo:'MTN MoMo', celtiis_cash:'Celtiis Cash',
  carte_bancaire:'Carte Bancaire', especes:'Espèces',
};

export default function OrdersPage() {
  const [orders, setOrders]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [statusFilter, setStatus]   = useState('');
  const [expanded, setExpanded]     = useState(null);

  useEffect(() => {
    orderAPI.getMyOrders({ status: statusFilter || undefined })
      .then(r => setOrders(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', height:60, display:'flex', alignItems:'center' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.5rem', textDecoration:'none' }}>
            <div style={{ width:32, height:32, borderRadius:8, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ShoppingBag size={16} color="#fff"/>
            </div>
            <span style={{ fontWeight:800, fontSize:'1.1rem', color:'var(--clr-text)' }}>Wahonù</span>
          </Link>
          <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.375rem', fontSize:'0.85rem', color:'var(--clr-text-secondary)', textDecoration:'none' }}>
            <ArrowLeft size={14}/> Retour
          </Link>
        </div>
      </div>

      <div className="container" style={{ padding:'1.5rem 1rem', maxWidth:680 }}>
        <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'1.25rem' }}>Mes commandes</h1>

        {/* Filtres statut */}
        <div style={{ display:'flex', gap:'0.5rem', overflowX:'auto', paddingBottom:'2px', marginBottom:'1.25rem' }}>
          {[{value:'',label:'Toutes'}, ...Object.entries(STATUS_CONFIG).map(([v,c])=>({value:v,label:c.label}))].map(f => (
            <button key={f.value} onClick={() => setStatus(f.value)}
              style={{ flexShrink:0, padding:'0.35rem 0.875rem', borderRadius:'var(--radius-full)', border:`1.5px solid ${statusFilter===f.value?'var(--clr-primary)':'var(--clr-border)'}`, background:statusFilter===f.value?'var(--clr-primary)':'transparent', color:statusFilter===f.value?'#fff':'var(--clr-text-secondary)', fontWeight:600, fontSize:'0.78rem', cursor:'pointer', whiteSpace:'nowrap', transition:'all 0.2s' }}>
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
            {[...Array(4)].map((_,i) => <div key={i} className="skeleton" style={{ height:100, borderRadius:'var(--radius-lg)' }}/>)}
          </div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><Package/></div>
            <h3>Aucune commande</h3>
            <p style={{ fontSize:'0.875rem', marginBottom:'1rem' }}>Vos commandes apparaîtront ici.</p>
            <Link to="/" className="btn btn-primary btn-sm">Explorer les boutiques</Link>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
            {orders.map(order => {
              const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
              const isOpen = expanded === order.id;
              return (
                <div key={order.id} style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--clr-border)', overflow:'hidden' }}>
                  {/* Header commande */}
                  <div onClick={() => setExpanded(isOpen ? null : order.id)} style={{ padding:'1rem', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.875rem' }}>
                    <div style={{ width:44, height:44, borderRadius:'var(--radius-md)', background: order.shop_logo ? `url(${order.shop_logo}) center/cover` : 'linear-gradient(135deg,var(--clr-primary),var(--clr-gold))', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700, flexShrink:0, fontSize:'1.1rem' }}>
                      {!order.shop_logo && order.shop_name?.[0]}
                    </div>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:'0.15rem' }}>{order.shop_name}</div>
                      <div style={{ display:'flex', alignItems:'center', gap:'0.625rem', flexWrap:'wrap' }}>
                        <span style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)', fontFamily:'var(--font-mono)' }}>#{order.reference}</span>
                        <span style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)' }}>{new Date(order.created_at).toLocaleDateString('fr-FR')}</span>
                        <span className={`badge ${cfg.badge}`} style={{ fontSize:'0.65rem' }}>{cfg.emoji} {cfg.label}</span>
                      </div>
                    </div>
                    <div style={{ textAlign:'right', flexShrink:0 }}>
                      <div style={{ fontWeight:800, fontFamily:'var(--font-mono)', fontSize:'0.95rem', color:'var(--clr-primary)' }}>{Number(order.total).toLocaleString()}</div>
                      <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)' }}>FCFA</div>
                    </div>
                    {isOpen ? <ChevronUp size={16} color="var(--clr-text-muted)"/> : <ChevronDown size={16} color="var(--clr-text-muted)"/>}
                  </div>

                  {/* Détails expandés */}
                  {isOpen && (
                    <div style={{ borderTop:'1px solid var(--clr-border)', padding:'1rem', background:'var(--clr-surface-2)', display:'flex', flexDirection:'column', gap:'0.875rem' }}>
                      {/* Articles */}
                      <div>
                        <div style={{ fontWeight:600, fontSize:'0.8rem', color:'var(--clr-text-secondary)', marginBottom:'0.5rem' }}>Articles</div>
                        {order.items?.map(item => (
                          <div key={item.id} style={{ display:'flex', alignItems:'center', gap:'0.625rem', marginBottom:'0.375rem' }}>
                            <div style={{ width:32, height:32, borderRadius:6, background:'var(--clr-surface)', overflow:'hidden', flexShrink:0 }}>
                              {item.image_url ? <img src={item.image_url} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/> : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem' }}>📦</div>}
                            </div>
                            <span style={{ flex:1, fontSize:'0.85rem' }}>{item.product_name} × {item.quantity}</span>
                            <span style={{ fontWeight:700, fontSize:'0.85rem', fontFamily:'var(--font-mono)' }}>{Number(item.subtotal).toLocaleString()} FCFA</span>
                          </div>
                        ))}
                      </div>
                      {/* Infos paiement + livraison */}
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.5rem' }}>
                        {[
                          { label:'Paiement',   value: PAYMENT_LABELS[order.payment_method] || order.payment_method },
                          { label:'Transaction', value: order.transaction_ref, mono:true },
                          { label:'Livraison à', value: order.delivery_city },
                          { label:'Tél. livraison', value: order.delivery_phone },
                        ].map(({ label, value, mono }) => value && (
                          <div key={label} style={{ padding:'0.5rem 0.75rem', background:'var(--clr-surface)', borderRadius:'var(--radius-sm)', border:'1px solid var(--clr-border)' }}>
                            <div style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)' }}>{label}</div>
                            <div style={{ fontWeight:600, fontSize:'0.82rem', fontFamily: mono ? 'var(--font-mono)' : 'inherit' }}>{value}</div>
                          </div>
                        ))}
                      </div>
                      {order.notes && (
                        <div style={{ padding:'0.625rem 0.875rem', background:'#FFFBEB', border:'1px solid #FDE68A', borderRadius:'var(--radius-sm)', fontSize:'0.82rem', color:'#78350F' }}>
                          📝 {order.notes}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
