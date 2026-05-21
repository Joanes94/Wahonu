import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { shopAPI, productAPI, orderAPI } from '../../services/api';
import { Store, Package, TrendingUp, AlertCircle, Plus, ArrowRight, ClipboardList, DollarSign } from 'lucide-react';

export default function VendorDashboard() {
  const { user } = useAuth();
  const [shops, setShops]     = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      shopAPI.getMyShops(),
      productAPI.getMyProducts(),
      orderAPI.getShopOrders({ limit: 5 }),
    ]).then(([s, p, o]) => {
      setShops(s.data.data);
      setProducts(p.data.data);
      setOrders(o.data.data);
    }).finally(() => setLoading(false));
  }, []);

  const totalStock   = products.reduce((acc, p) => acc + p.stock, 0);
  const outOfStock   = products.filter(p => p.stock === 0).length;
  const pendingOrders = orders.filter(o => o.status === 'pending').length;
  const revenue      = orders.filter(o => o.status !== 'cancelled').reduce((acc, o) => acc + Number(o.total), 0);
  const firstName    = user?.full_name?.split(' ')[0] || 'Vendeur';

  const STATUS_BADGE = { pending:'badge-warning', confirmed:'badge-info', shipped:'badge-primary', delivered:'badge-success', cancelled:'badge-neutral' };
  const STATUS_LABEL = { pending:'⏳ En attente', confirmed:'✅ Confirmée', shipped:'🚚 Expédiée', delivered:'📦 Livrée', cancelled:'❌ Annulée' };

  if (loading) return (
    <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
      {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height:80, borderRadius:'var(--radius-lg)' }} />)}
    </div>
  );

  return (
    <div className="fade-in">
      {/* Welcome banner */}
      <div style={{ background:'linear-gradient(135deg, var(--clr-secondary), #2d1b69)', borderRadius:'var(--radius-xl)', padding:'1.5rem', marginBottom:'1.5rem', color:'#fff', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', right:'-20px', top:'-20px', width:140, height:140, borderRadius:'50%', background:'rgba(255,255,255,0.04)' }} />
        <div style={{ position:'absolute', right:'30px', bottom:'-30px', width:100, height:100, borderRadius:'50%', background:'rgba(255,107,53,0.15)' }} />
        <p style={{ color:'rgba(255,255,255,0.6)', fontSize:'0.85rem', marginBottom:'0.2rem' }}>Bienvenue,</p>
        <h2 style={{ color:'#fff', fontSize:'1.4rem', fontWeight:800, marginBottom:'0.5rem' }}>👋 {firstName} !</h2>
        <p style={{ color:'rgba(255,255,255,0.65)', fontSize:'0.82rem' }}>
          {pendingOrders > 0
            ? `🔔 ${pendingOrders} commande${pendingOrders > 1 ? 's' : ''} en attente de confirmation.`
            : 'Aucune commande en attente. Tout est à jour !'}
        </p>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(2, 1fr)', gap:'0.75rem', marginBottom:'1.5rem' }}>
        {[
          { icon: Store,         label:'Boutiques',     value: shops.length,    sub:`/ 3 max`,              color:'#6366F1', bg:'#EEF2FF' },
          { icon: Package,       label:'Produits',      value: products.length, sub:'référencés',           color:'#0EA5E9', bg:'#F0F9FF' },
          { icon: ClipboardList, label:'Commandes',     value: orders.length,   sub:`${pendingOrders} en attente`, color:'#F59E0B', bg:'#FFFBEB' },
          { icon: DollarSign,    label:'Revenus',       value: `${(revenue/1000).toFixed(0)}k`, sub:'FCFA total', color:'#22C55E', bg:'#F0FDF4' },
        ].map(({ icon: Icon, label, value, sub, color, bg }) => (
          <div key={label} className="stat-card">
            <div className="stat-icon" style={{ background: bg }}>
              <Icon size={22} color={color} />
            </div>
            <div>
              <div className="stat-value" style={{ fontSize:'1.4rem' }}>{value}</div>
              <div className="stat-label">{label}</div>
              <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)' }}>{sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Commandes récentes */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'0.875rem' }}>
        <h3 className="section-title" style={{ margin:0 }}>Commandes récentes</h3>
        <Link to="/vendor/orders" style={{ fontSize:'0.8rem', fontWeight:600, display:'flex', alignItems:'center', gap:'0.25rem' }}>
          Voir tout <ArrowRight size={14} />
        </Link>
      </div>

      {orders.length === 0 ? (
        <div style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'2px dashed var(--clr-border)', padding:'1.5rem', textAlign:'center', marginBottom:'1.5rem' }}>
          <p style={{ fontSize:'0.85rem', color:'var(--clr-text-muted)' }}>Aucune commande reçue pour l'instant.</p>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem', marginBottom:'1.5rem' }}>
          {orders.slice(0,5).map(order => (
            <div key={order.id} style={{ display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.75rem', background:'var(--clr-surface)', borderRadius:'var(--radius-md)', border:'1px solid var(--clr-border)' }}>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:'0.85rem', fontFamily:'var(--font-mono)' }}>#{order.reference}</div>
                <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>{order.client_name} · {new Date(order.created_at).toLocaleDateString('fr-FR')}</div>
              </div>
              <span className={`badge ${STATUS_BADGE[order.status] || 'badge-neutral'}`} style={{ fontSize:'0.65rem', flexShrink:0 }}>
                {STATUS_LABEL[order.status] || order.status}
              </span>
              <span style={{ fontWeight:800, fontFamily:'var(--font-mono)', fontSize:'0.85rem', color:'var(--clr-primary)', flexShrink:0 }}>
                {Number(order.total).toLocaleString()} F
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Boutiques */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'0.875rem' }}>
        <h3 className="section-title" style={{ margin:0 }}>Mes boutiques</h3>
        <Link to="/vendor/shops" style={{ fontSize:'0.8rem', fontWeight:600, display:'flex', alignItems:'center', gap:'0.25rem' }}>
          Voir tout <ArrowRight size={14} />
        </Link>
      </div>

      {shops.length === 0 ? (
        <div style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'2px dashed var(--clr-border)', padding:'2rem', textAlign:'center' }}>
          <div style={{ fontSize:'2.5rem', marginBottom:'0.75rem' }}>🏪</div>
          <h4 style={{ marginBottom:'0.5rem' }}>Aucune boutique</h4>
          <p style={{ fontSize:'0.85rem', color:'var(--clr-text-muted)', marginBottom:'1.25rem' }}>Créez votre première boutique pour commencer à vendre.</p>
          <Link to="/vendor/shops" className="btn btn-primary btn-sm"><Plus size={14} /> Créer ma boutique</Link>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'0.625rem' }}>
          {shops.map(shop => (
            <div key={shop.id} className="card" style={{ padding:'1rem' }}>
              <div style={{ display:'flex', alignItems:'center', gap:'0.875rem' }}>
                <div style={{ width:44, height:44, borderRadius:'var(--radius-md)', background: shop.logo_url ? 'none' : 'linear-gradient(135deg, var(--clr-primary), var(--clr-gold))', overflow:'hidden', flexShrink:0 }}>
                  {shop.logo_url
                    ? <img src={shop.logo_url} alt={shop.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                    : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:'1.25rem', fontWeight:700 }}>{shop.name[0]}</div>
                  }
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontWeight:700, color:'var(--clr-text)' }} className="truncate">{shop.name}</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>{shop.product_count || 0} produits · {shop.category || 'Général'}</div>
                </div>
                <span className={`badge ${shop.is_active && !shop.is_suspended ? 'badge-success' : 'badge-error'}`} style={{ flexShrink:0 }}>
                  {shop.is_suspended ? 'Suspendue' : shop.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Alertes stock */}
      {outOfStock > 0 && (
        <div className="alert alert-warning" style={{ marginTop:'1.25rem' }}>
          <AlertCircle size={16} />
          <div>
            <strong>{outOfStock} produit{outOfStock > 1 ? 's' : ''} en rupture de stock.</strong>
            {' '}<Link to="/vendor/products" style={{ fontWeight:700 }}>Réapprovisionner →</Link>
          </div>
        </div>
      )}
    </div>
  );
}
