import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { productAPI, messageAPI } from '../../services/api';
import { ArrowLeft, Store, Tag, ShoppingCart, MessageSquare, Plus, Minus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import toast from 'react-hot-toast';

const CAT_EMOJI = { mode:'👗', electronique:'📱', alimentation:'🥘', beaute:'💄', maison:'🏠', artisanat:'🎨', agriculture:'🌱', services:'🔧', sport:'⚽', autre:'📦' };

export default function ProductPage() {
  const { id }       = useParams();
  const { user }     = useAuth();
  const { addItem, items } = useCart();
  const navigate     = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [contactLoading, setContactLoading] = useState(false);

  useEffect(() => {
    productAPI.getProduct(id)
      .then(r => setProduct(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div style={{ minHeight:'100vh', padding:'1.5rem' }}>
      <div style={{ maxWidth:600, margin:'0 auto', display:'flex', flexDirection:'column', gap:'1rem' }}>
        <div className="skeleton" style={{ height:300, borderRadius:'var(--radius-xl)' }}/>
        <div className="skeleton" style={{ height:24, width:'60%' }}/>
        <div className="skeleton" style={{ height:80 }}/>
      </div>
    </div>
  );

  if (!product) return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'1rem' }}>
      <div style={{ fontSize:'4rem' }}>📦</div>
      <h2>Produit introuvable</h2>
      <Link to="/" className="btn btn-primary"><ArrowLeft size={16}/> Retour</Link>
    </div>
  );

  const inStock      = product.stock > 0;
  const isOwner      = user?.id === product.vendor_id;

  const handleContact = async () => {
    if (!user) { navigate('/login'); return; }
    setContactLoading(true);
    try {
      const res = await messageAPI.getOrCreate({ vendor_id: product.vendor_id, shop_id: product.shop_id });
      navigate(`/messages?conv=${res.data.data.id}`);
    } catch {
      toast.error('Impossible d\'ouvrir la conversation.');
    } finally { setContactLoading(false); }
  };
  const cartItem     = items.find(i => i.product_id === product.id);
  const cartQty      = cartItem?.quantity || 0;
  const differentShop = items.length > 0 && items[0].shop_id !== product.shop_id;

  const handleAddToCart = () => {
    if (!user) { navigate('/login'); return; }
    addItem({ ...product, shop_name: product.shop_name }, qty);
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      {/* Back */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', padding:'0.75rem 0' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <Link to={`/shop/${product.shop_slug}`} style={{ display:'inline-flex', alignItems:'center', gap:'0.375rem', color:'var(--clr-text-secondary)', fontSize:'0.875rem', textDecoration:'none', fontWeight:500 }}>
            <ArrowLeft size={15}/> {product.shop_name}
          </Link>
          {/* Cart indicator */}
          <Link to="/cart" style={{ position:'relative', display:'flex', alignItems:'center', gap:'0.375rem', textDecoration:'none', fontSize:'0.85rem', color:'var(--clr-text-secondary)', padding:'0.375rem 0.75rem', border:'1px solid var(--clr-border)', borderRadius:'var(--radius-md)' }}>
            <ShoppingCart size={16}/>
            {cartQty > 0 && <span style={{ fontWeight:700, color:'var(--clr-primary)' }}>{cartQty}</span>}
          </Link>
        </div>
      </div>

      <div className="container" style={{ padding:'1.5rem 1rem', maxWidth:700 }}>
        {/* Image */}
        <div style={{ borderRadius:'var(--radius-xl)', overflow:'hidden', background:'var(--clr-surface)', border:'1px solid var(--clr-border)', marginBottom:'1.5rem', aspectRatio:'4/3', maxHeight:360 }}>
          {product.image_url
            ? <img src={product.image_url} alt={product.name} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
            : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'6rem', background:'var(--clr-surface-2)' }}>{CAT_EMOJI[product.category]||'📦'}</div>
          }
        </div>

        <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:'1rem', marginBottom:'0.75rem', flexWrap:'wrap' }}>
          <h1 style={{ fontSize:'1.4rem', fontWeight:800, flex:1 }}>{product.name}</h1>
          <span className={`badge ${inStock ? 'badge-success' : 'badge-error'}`} style={{ flexShrink:0 }}>
            {inStock ? `${product.stock} en stock` : 'Rupture'}
          </span>
        </div>

        <div style={{ fontSize:'1.75rem', fontWeight:900, color:'var(--clr-primary)', fontFamily:'var(--font-mono)', marginBottom:'0.75rem' }}>
          {Number(product.price).toLocaleString()} <span style={{ fontSize:'1rem', fontWeight:600 }}>FCFA</span>
        </div>

        <div style={{ display:'flex', gap:'0.75rem', flexWrap:'wrap', marginBottom:'1.25rem' }}>
          {product.category && (
            <span style={{ display:'flex', alignItems:'center', gap:'0.25rem', fontSize:'0.8rem', color:'var(--clr-text-muted)', background:'var(--clr-surface-2)', padding:'0.25rem 0.625rem', borderRadius:'var(--radius-full)' }}>
              <Tag size={12}/>{product.category}
            </span>
          )}
          <Link to={`/shop/${product.shop_slug}`} style={{ display:'flex', alignItems:'center', gap:'0.25rem', fontSize:'0.8rem', color:'var(--clr-text-muted)', background:'var(--clr-surface-2)', padding:'0.25rem 0.625rem', borderRadius:'var(--radius-full)', textDecoration:'none' }}>
            <Store size={12}/>{product.shop_name}
          </Link>
        </div>

        {product.description && (
          <div style={{ background:'var(--clr-surface)', border:'1px solid var(--clr-border)', borderRadius:'var(--radius-lg)', padding:'1rem', marginBottom:'1.5rem' }}>
            <h3 style={{ fontSize:'0.9rem', fontWeight:700, marginBottom:'0.5rem' }}>Description</h3>
            <p style={{ fontSize:'0.875rem', lineHeight:1.7, color:'var(--clr-text-secondary)' }}>{product.description}</p>
          </div>
        )}

        {/* CTA */}
        {user?.role === 'client' || user?.role === 'admin' ? (
          <div style={{ display:'flex', flexDirection:'column', gap:'0.875rem' }}>
            {differentShop && (
              <div className="alert alert-warning">
                ⚠️ Votre panier contient des articles d'une autre boutique. Videz-le d'abord ou commandez-les séparément.
              </div>
            )}
            {/* Sélecteur quantité */}
            {inStock && !differentShop && (
              <div style={{ display:'flex', alignItems:'center', gap:'1rem' }}>
                <span style={{ fontSize:'0.85rem', fontWeight:600, color:'var(--clr-text-secondary)' }}>Quantité :</span>
                <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', background:'var(--clr-surface-2)', padding:'0.25rem', borderRadius:'var(--radius-md)', border:'1px solid var(--clr-border)' }}>
                  <button onClick={() => setQty(q => Math.max(1, q-1))} style={{ width:30, height:30, borderRadius:'var(--radius-sm)', border:'none', background:'var(--clr-surface)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }} disabled={qty<=1}><Minus size={14}/></button>
                  <span style={{ fontWeight:800, minWidth:24, textAlign:'center', fontFamily:'var(--font-mono)' }}>{qty}</span>
                  <button onClick={() => setQty(q => Math.min(product.stock, q+1))} style={{ width:30, height:30, borderRadius:'var(--radius-sm)', border:'none', background:'var(--clr-surface)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }} disabled={qty>=product.stock}><Plus size={14}/></button>
                </div>
              </div>
            )}
            <button onClick={handleAddToCart} className="btn btn-primary btn-full btn-lg" disabled={!inStock || differentShop} style={{ opacity: !inStock || differentShop ? 0.5 : 1 }}>
              <ShoppingCart size={18}/> {!inStock ? 'Rupture de stock' : `Ajouter au panier · ${(product.price*qty).toLocaleString()} FCFA`}
            </button>
            {cartQty > 0 && (
              <Link to="/cart" className="btn btn-outline btn-full">
                Voir le panier ({cartQty} article{cartQty>1?'s':''})
              </Link>
            )}
          </div>
        ) : !user ? (
          <div style={{ background:'var(--clr-primary-light)', borderRadius:'var(--radius-lg)', padding:'1rem', textAlign:'center' }}>
            <p style={{ color:'var(--clr-primary-dark)', fontSize:'0.875rem', marginBottom:'0.75rem', fontWeight:500 }}>
              Connectez-vous pour ajouter au panier
            </p>
            <div style={{ display:'flex', gap:'0.75rem', justifyContent:'center' }}>
              <Link to="/login" className="btn btn-primary btn-sm">Se connecter</Link>
              <Link to="/register" className="btn btn-outline btn-sm">S'inscrire</Link>
            </div>
          </div>
        ) : null}

        {/* Seller info */}
        <div style={{ background:'var(--clr-surface)', border:'1px solid var(--clr-border)', borderRadius:'var(--radius-lg)', padding:'1rem', marginTop:'1.5rem', display:'flex', alignItems:'center', gap:'0.875rem' }}>
          <Link to={`/shop/${product.shop_slug}`} style={{ width:44, height:44, borderRadius:'var(--radius-md)', background: product.shop_logo ? `url(${product.shop_logo}) center/cover` : 'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700, flexShrink:0, textDecoration:'none', fontSize:'1.2rem' }}>
            {!product.shop_logo && product.shop_name?.[0]}
          </Link>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:700, fontSize:'0.875rem' }}>{product.shop_name}</div>
            <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>Vendeur : {product.vendor_name}</div>
          </div>
          <Link to={`/shop/${product.shop_slug}`} className="btn btn-ghost btn-sm" style={{ flexShrink:0 }}>Voir la boutique</Link>
        </div>
      </div>
    </div>
  );
}
