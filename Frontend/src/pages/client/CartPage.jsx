import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, ArrowRight } from 'lucide-react';

export default function CartPage() {
  const { items, removeItem, updateQty, total, itemCount, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'2rem', textAlign:'center' }}>
      <div style={{ fontSize:'5rem', marginBottom:'1rem' }}>🛒</div>
      <h2 style={{ marginBottom:'0.5rem' }}>Panier vide</h2>
      <p style={{ color:'var(--clr-text-muted)', marginBottom:'1.5rem' }}>Explorez les boutiques et ajoutez des produits.</p>
      <Link to="/" className="btn btn-primary"><ShoppingBag size={16}/> Explorer</Link>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      {/* Header */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', padding:'0 0', height:60, display:'flex', alignItems:'center' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
            <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.375rem', color:'var(--clr-text-secondary)', textDecoration:'none', fontSize:'0.875rem' }}>
              <ArrowLeft size={15}/> Continuer mes achats
            </Link>
          </div>
          <button onClick={clearCart} style={{ fontSize:'0.8rem', color:'var(--clr-error)', background:'none', border:'none', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.3rem' }}>
            <Trash2 size={14}/> Vider
          </button>
        </div>
      </div>

      <div className="container" style={{ padding:'1.5rem 1rem', maxWidth:680 }}>
        <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.25rem' }}>Mon panier</h1>
        <p style={{ color:'var(--clr-text-muted)', fontSize:'0.85rem', marginBottom:'1.5rem' }}>
          {itemCount} article{itemCount > 1 ? 's' : ''} — boutique <strong>{items[0]?.shop_name}</strong>
        </p>

        {/* Items */}
        <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem', marginBottom:'1.5rem' }}>
          {items.map(item => (
            <div key={item.product_id} style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--clr-border)', padding:'1rem', display:'flex', alignItems:'center', gap:'0.875rem' }}>
              <div style={{ width:60, height:60, borderRadius:'var(--radius-sm)', background:'var(--clr-surface-2)', overflow:'hidden', flexShrink:0 }}>
                {item.image_url
                  ? <img src={item.image_url} alt={item.name} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                  : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem' }}>📦</div>
                }
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:'0.15rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{item.name}</div>
                <div style={{ fontSize:'0.8rem', color:'var(--clr-primary)', fontWeight:700, fontFamily:'var(--font-mono)' }}>{item.price.toLocaleString()} FCFA</div>
              </div>
              {/* Qty controls */}
              <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', flexShrink:0 }}>
                <button onClick={() => updateQty(item.product_id, item.quantity - 1)} disabled={item.quantity <= 1} style={{ width:28, height:28, borderRadius:'50%', border:'1px solid var(--clr-border)', background:'var(--clr-surface-2)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', opacity: item.quantity <= 1 ? 0.4 : 1 }}>
                  <Minus size={12}/>
                </button>
                <span style={{ fontWeight:700, fontSize:'0.9rem', minWidth:24, textAlign:'center' }}>{item.quantity}</span>
                <button onClick={() => updateQty(item.product_id, item.quantity + 1)} disabled={item.quantity >= item.stock} style={{ width:28, height:28, borderRadius:'50%', border:'1px solid var(--clr-border)', background:'var(--clr-surface-2)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', opacity: item.quantity >= item.stock ? 0.4 : 1 }}>
                  <Plus size={12}/>
                </button>
              </div>
              <div style={{ textAlign:'right', flexShrink:0, minWidth:90 }}>
                <div style={{ fontWeight:800, fontSize:'0.95rem', fontFamily:'var(--font-mono)', color:'var(--clr-text)' }}>{(item.price * item.quantity).toLocaleString()}</div>
                <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)' }}>FCFA</div>
              </div>
              <button onClick={() => removeItem(item.product_id)} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-error)', padding:'0.25rem', flexShrink:0 }}>
                <Trash2 size={16}/>
              </button>
            </div>
          ))}
        </div>

        {/* Résumé */}
        <div style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-xl)', border:'1px solid var(--clr-border)', padding:'1.25rem' }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'0.75rem', fontSize:'0.875rem', color:'var(--clr-text-secondary)' }}>
            <span>Sous-total ({itemCount} articles)</span>
            <span>{total.toLocaleString()} FCFA</span>
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.25rem', fontWeight:800, fontSize:'1.1rem', borderTop:'1px solid var(--clr-border)', paddingTop:'0.75rem' }}>
            <span>Total</span>
            <span style={{ color:'var(--clr-primary)', fontFamily:'var(--font-mono)' }}>{total.toLocaleString()} FCFA</span>
          </div>

          {user ? (
            <button onClick={() => navigate('/checkout')} className="btn btn-primary btn-full btn-lg">
              Passer la commande <ArrowRight size={18}/>
            </button>
          ) : (
            <div style={{ textAlign:'center' }}>
              <p style={{ fontSize:'0.875rem', color:'var(--clr-text-muted)', marginBottom:'0.75rem' }}>Connectez-vous pour commander</p>
              <Link to="/login" className="btn btn-primary btn-full">Se connecter</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
