import { useState, useEffect } from 'react';
import { orderAPI, shopAPI } from '../../services/api';
import { Package, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_CONFIG = {
  pending:   { label:'En attente',   badge:'badge-warning', emoji:'⏳', next: [{ value:'confirmed', label:'✅ Confirmer'  }, { value:'cancelled', label:'❌ Annuler' }] },
  confirmed: { label:'Confirmée',    badge:'badge-info',    emoji:'✅', next: [{ value:'shipped',   label:'🚚 Expédier'  }, { value:'cancelled', label:'❌ Annuler' }] },
  shipped:   { label:'En livraison', badge:'badge-primary', emoji:'🚚', next: [{ value:'delivered', label:'📦 Livrée'    }] },
  delivered: { label:'Livrée',       badge:'badge-success', emoji:'📦', next: [] },
  cancelled: { label:'Annulée',      badge:'badge-neutral', emoji:'❌', next: [] },
};
const PAYMENT_LABELS = {
  moov_money:'Moov Money', mtn_momo:'MTN MoMo', celtiis_cash:'Celtiis Cash',
  carte_bancaire:'Carte Bancaire', especes:'Espèces',
};

export default function VendorOrders() {
  const [orders, setOrders]     = useState([]);
  const [shops, setShops]       = useState([]);
  const [loading, setLoading]   = useState(true);
  const [statusFilter, setStatus] = useState('');
  const [shopFilter, setShopFilter] = useState('');
  const [expanded, setExpanded] = useState(null);
  const [updating, setUpdating] = useState(null);

  useEffect(() => {
    Promise.all([
      orderAPI.getShopOrders({ status: statusFilter||undefined, shop_id: shopFilter||undefined }),
      shopAPI.getMyShops(),
    ]).then(([o, s]) => {
      setOrders(o.data.data);
      setShops(s.data.data);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [statusFilter, shopFilter]);

  const handleStatusUpdate = async (orderId, status) => {
    setUpdating(orderId + status);
    try {
      await orderAPI.updateStatus(orderId, status);
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));
      toast.success(`Commande ${STATUS_CONFIG[status]?.label.toLowerCase()}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur.');
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="fade-in">
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.25rem', flexWrap:'wrap', gap:'0.75rem' }}>
        <div>
          <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.2rem' }}>Commandes reçues</h1>
          <p style={{ color:'var(--clr-text-muted)', fontSize:'0.85rem' }}>{orders.length} commande{orders.length>1?'s':''}</p>
        </div>
      </div>

      {/* Filtres */}
      <div style={{ display:'flex', gap:'0.625rem', marginBottom:'1.25rem', flexWrap:'wrap' }}>
        <div style={{ display:'flex', gap:'0.375rem', overflowX:'auto' }}>
          {[{value:'',label:'Tout'}, ...Object.entries(STATUS_CONFIG).map(([v,c])=>({value:v,label:c.emoji+' '+c.label}))].map(f => (
            <button key={f.value} onClick={() => setStatus(f.value)}
              style={{ flexShrink:0, padding:'0.35rem 0.75rem', borderRadius:'var(--radius-full)', border:`1.5px solid ${statusFilter===f.value?'var(--clr-primary)':'var(--clr-border)'}`, background:statusFilter===f.value?'var(--clr-primary)':'transparent', color:statusFilter===f.value?'#fff':'var(--clr-text-secondary)', fontWeight:600, fontSize:'0.75rem', cursor:'pointer', whiteSpace:'nowrap', transition:'all 0.2s' }}>
              {f.label}
            </button>
          ))}
        </div>
        {shops.length > 1 && (
          <select value={shopFilter} onChange={e => setShopFilter(e.target.value)} className="form-select" style={{ width:'auto', minWidth:150, fontSize:'0.85rem' }}>
            <option value="">Toutes boutiques</option>
            {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>

      {loading ? (
        <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
          {[...Array(4)].map((_,i) => <div key={i} className="skeleton" style={{ height:80, borderRadius:'var(--radius-lg)' }}/>)}
        </div>
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Package/></div>
          <h3>Aucune commande</h3>
          <p style={{ fontSize:'0.875rem' }}>Les commandes de vos boutiques apparaîtront ici.</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'0.625rem' }}>
          {orders.map(order => {
            const cfg   = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
            const isOpen = expanded === order.id;
            return (
              <div key={order.id} style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:`1.5px solid ${isOpen ? 'var(--clr-primary)' : 'var(--clr-border)'}`, overflow:'hidden', transition:'border-color 0.2s' }}>
                {/* Header */}
                <div onClick={() => setExpanded(isOpen ? null : order.id)} style={{ padding:'0.875rem 1rem', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.75rem' }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', flexWrap:'wrap', marginBottom:'0.2rem' }}>
                      <span style={{ fontWeight:700, fontSize:'0.875rem', fontFamily:'var(--font-mono)' }}>#{order.reference}</span>
                      <span className={`badge ${cfg.badge}`} style={{ fontSize:'0.65rem' }}>{cfg.emoji} {cfg.label}</span>
                    </div>
                    <div style={{ fontSize:'0.78rem', color:'var(--clr-text-muted)' }}>
                      {order.client_name} · {new Date(order.created_at).toLocaleDateString('fr-FR')} · {PAYMENT_LABELS[order.payment_method]}
                    </div>
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontWeight:800, fontFamily:'var(--font-mono)', fontSize:'0.95rem', color:'var(--clr-primary)' }}>{Number(order.total).toLocaleString()}</div>
                    <div style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)' }}>FCFA</div>
                  </div>
                  {isOpen ? <ChevronUp size={15} color="var(--clr-text-muted)"/> : <ChevronDown size={15} color="var(--clr-text-muted)"/>}
                </div>

                {/* Détails */}
                {isOpen && (
                  <div style={{ borderTop:'1px solid var(--clr-border)', padding:'1rem', background:'var(--clr-surface-2)', display:'flex', flexDirection:'column', gap:'1rem' }}>
                    {/* Articles */}
                    <div>
                      <div style={{ fontWeight:600, fontSize:'0.8rem', color:'var(--clr-text-secondary)', marginBottom:'0.5rem' }}>Articles commandés</div>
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

                    {/* Infos client + livraison */}
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.5rem', fontSize:'0.82rem' }}>
                      {[
                        { label:'Client',       value: order.client_name     },
                        { label:'Tél. client',  value: order.client_phone    },
                        { label:'Livraison',    value: order.delivery_address },
                        { label:'Ville',        value: order.delivery_city   },
                        { label:'Tél. livraison',value: order.delivery_phone  },
                        { label:'Paiement',     value: PAYMENT_LABELS[order.payment_method] },
                        { label:'Transaction',  value: order.transaction_ref, mono:true },
                      ].map(({ label, value, mono }) => value && (
                        <div key={label} style={{ padding:'0.5rem 0.75rem', background:'var(--clr-surface)', borderRadius:'var(--radius-sm)', border:'1px solid var(--clr-border)' }}>
                          <div style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)' }}>{label}</div>
                          <div style={{ fontWeight:600, fontFamily: mono?'var(--font-mono)':'inherit' }}>{value}</div>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <div style={{ padding:'0.625rem 0.875rem', background:'#FFFBEB', border:'1px solid #FDE68A', borderRadius:'var(--radius-sm)', fontSize:'0.82rem', color:'#78350F' }}>
                        📝 {order.notes}
                      </div>
                    )}

                    {/* Actions statut */}
                    {cfg.next.length > 0 && (
                      <div>
                        <div style={{ fontWeight:600, fontSize:'0.8rem', color:'var(--clr-text-secondary)', marginBottom:'0.5rem' }}>Mettre à jour le statut</div>
                        <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
                          {cfg.next.map(action => (
                            <button key={action.value} onClick={() => handleStatusUpdate(order.id, action.value)}
                              disabled={updating === order.id + action.value}
                              style={{ padding:'0.5rem 1rem', borderRadius:'var(--radius-md)', border:'none', cursor:'pointer', fontWeight:600, fontSize:'0.82rem', background: action.value==='cancelled' ? '#FEE2E2' : 'var(--clr-primary)', color: action.value==='cancelled' ? '#DC2626' : '#fff', opacity: updating === order.id + action.value ? 0.6 : 1, display:'flex', alignItems:'center', gap:'0.375rem', transition:'all 0.2s' }}>
                              {updating === order.id + action.value ? <span className="spinner" style={{ borderTopColor: action.value==='cancelled'?'#DC2626':'#fff', width:'0.75rem', height:'0.75rem' }}/> : null}
                              {action.label}
                            </button>
                          ))}
                        </div>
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
  );
}
