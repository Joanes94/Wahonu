import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { shopAPI, productAPI, messageAPI } from '../../services/api';
import { MapPin, Tag, Package, ArrowLeft, Search, MessageSquare } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const CAT_EMOJI = { mode:'👗', electronique:'📱', alimentation:'🥘', beaute:'💄', maison:'🏠', artisanat:'🎨', agriculture:'🌱', services:'🔧', sport:'⚽', autre:'📦' };

export default function ShopPage() {
  const { slug }     = useParams();
  const { user }     = useAuth();
  const navigate     = useNavigate();
  const [shop, setShop]         = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [contactLoading, setContactLoading] = useState(false);

  useEffect(() => {
    shopAPI.getShop(slug)
      .then(r => {
        setShop(r.data.data);
        return productAPI.getShopProducts(r.data.data.id, { limit: 50 });
      })
      .then(r => setProducts(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const handleContact = async () => {
    if (!user) { navigate('/login'); return; }
    // Empêcher le vendeur de se contacter lui-même
    if (user.id === shop.owner_id) {
      toast.error('Vous ne pouvez pas vous contacter vous-même.');
      return;
    }
    setContactLoading(true);
    try {
      // Si l'utilisateur est un vendeur/admin qui contacte, on passe en tant que client
      const payload = user.role === 'vendor'
        ? { vendor_id: user.id }    // le vendeur connecté contacte le proprio de la boutique
        : { vendor_id: shop.owner_id, shop_id: shop.id };

      const res = await messageAPI.getOrCreate(payload);
      navigate(`/messages?conv=${res.data.data.id}`);
    } catch {
      toast.error('Impossible d\'ouvrir la conversation.');
    } finally {
      setContactLoading(false); }
  };

  const filtered = products.filter(p =>
    !search || p.name.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div style={{ minHeight:'100vh' }}>
      <div className="skeleton" style={{ height:200 }} />
      <div className="container" style={{ padding:'1.5rem 1rem' }}>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px,1fr))', gap:'0.875rem' }}>
          {[...Array(6)].map((_,i) => <div key={i} className="skeleton" style={{ height:220, borderRadius:'var(--radius-lg)' }} />)}
        </div>
      </div>
    </div>
  );

  if (!shop) return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'1rem' }}>
      <div style={{ fontSize:'4rem' }}>🏪</div>
      <h2>Boutique introuvable</h2>
      <Link to="/" className="btn btn-primary"><ArrowLeft size={16}/> Retour</Link>
    </div>
  );

  const isOwner = user?.id === shop.owner_id;

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      {/* Banner */}
      <div style={{ height:180, background: shop.banner_url ? `url(${shop.banner_url}) center/cover` : 'linear-gradient(135deg, var(--clr-secondary), #4F46E5)', position:'relative' }}>
        <Link to="/" style={{ position:'absolute', top:16, left:16, background:'rgba(0,0,0,0.4)', backdropFilter:'blur(4px)', borderRadius:'var(--radius-md)', padding:'0.4rem 0.75rem', color:'#fff', textDecoration:'none', fontSize:'0.8rem', fontWeight:600, display:'flex', alignItems:'center', gap:'0.375rem' }}>
          <ArrowLeft size={14}/> Retour
        </Link>
        {/* Logo */}
        <div style={{ position:'absolute', bottom:-30, left:'1.5rem', width:60, height:60, borderRadius:'var(--radius-lg)', background: shop.logo_url ? `url(${shop.logo_url}) center/cover` : 'var(--clr-primary)', border:'4px solid var(--clr-surface)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:'1.5rem' }}>
          {!shop.logo_url && shop.name[0]}
        </div>
      </div>

      {/* Shop info */}
      <div className="container" style={{ paddingTop:'2.5rem', paddingBottom:'1rem' }}>
        <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:'1rem', flexWrap:'wrap', marginBottom:'0.75rem' }}>
          <div>
            <h1 style={{ fontSize:'1.5rem', fontWeight:800, marginBottom:'0.25rem' }}>{shop.name}</h1>
            <div style={{ display:'flex', alignItems:'center', gap:'1rem', flexWrap:'wrap' }}>
              {shop.category && (
                <span style={{ display:'flex', alignItems:'center', gap:'0.25rem', fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>
                  <Tag size={13}/>{shop.category}
                </span>
              )}
              {shop.location && (
                <span style={{ display:'flex', alignItems:'center', gap:'0.25rem', fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>
                  <MapPin size={13}/>{shop.location}
                </span>
              )}
              <span style={{ display:'flex', alignItems:'center', gap:'0.25rem', fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>
                <Package size={13}/>{products.length} produit{products.length > 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {/* Bouton contacter — visible pour tout le monde sauf le proprio */}
          {!isOwner && (
            <button
              onClick={handleContact}
              disabled={contactLoading}
              className="btn btn-primary btn-sm"
              style={{ display:'flex', alignItems:'center', gap:'0.5rem', flexShrink:0 }}
            >
              {contactLoading
                ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'0.875rem', height:'0.875rem' }}/> Ouverture…</>
                : <><MessageSquare size={15}/> Contacter le vendeur</>
              }
            </button>
          )}
        </div>

        {shop.description && (
          <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.875rem', lineHeight:1.7, maxWidth:600, marginBottom:'0.5rem' }}>
            {shop.description}
          </p>
        )}

        {/* Info vendeur */}
        <div style={{ display:'flex', alignItems:'center', gap:'0.625rem', marginTop:'0.75rem', padding:'0.625rem 0.875rem', background:'var(--clr-surface)', border:'1px solid var(--clr-border)', borderRadius:'var(--radius-lg)', width:'fit-content' }}>
          <div style={{ width:30, height:30, borderRadius:'50%', background: shop.owner_avatar ? `url(${shop.owner_avatar}) center/cover` : 'var(--clr-primary-light)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--clr-primary)', fontWeight:700, fontSize:'0.8rem' }}>
            {!shop.owner_avatar && shop.owner_name?.[0]}
          </div>
          <div>
            <div style={{ fontSize:'0.78rem', fontWeight:600, color:'var(--clr-text)' }}>{shop.owner_name}</div>
            <div style={{ fontSize:'0.68rem', color:'var(--clr-text-muted)' }}>Vendeur</div>
          </div>
          {!isOwner && (
            <button onClick={handleContact} disabled={contactLoading} style={{ marginLeft:'0.5rem', background:'none', border:'1px solid var(--clr-border)', borderRadius:'var(--radius-sm)', padding:'0.2rem 0.5rem', cursor:'pointer', fontSize:'0.72rem', color:'var(--clr-text-secondary)', display:'flex', alignItems:'center', gap:'0.25rem' }}>
              <MessageSquare size={11}/> Message
            </button>
          )}
        </div>
      </div>

      {/* Products */}
      <div className="container" style={{ paddingBottom:'3rem' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1rem', gap:'0.75rem', flexWrap:'wrap' }}>
          <h2 style={{ fontSize:'1.1rem', fontWeight:700 }}>Produits</h2>
          <div className="search-bar" style={{ flex:'0 1 260px' }}>
            <Search size={15} className="search-icon"/>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher dans cette boutique…" className="form-input" style={{ paddingLeft:'2.5rem' }}/>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3>{search ? 'Aucun résultat' : 'Aucun produit'}</h3>
            <p style={{ fontSize:'0.875rem' }}>{search ? 'Modifiez votre recherche.' : 'Cette boutique n\'a pas encore de produits.'}</p>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px,1fr))', gap:'0.875rem' }}>
            {filtered.map(p => (
              <Link key={p.id} to={`/product/${p.id}`} className="product-card" style={{ textDecoration:'none' }}>
                <div style={{ aspectRatio:'1', background:'var(--clr-surface-2)', overflow:'hidden' }}>
                  {p.image_url
                    ? <img src={p.image_url} alt={p.name} style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                    : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2.5rem' }}>{CAT_EMOJI[p.category]||'📦'}</div>
                  }
                </div>
                <div className="product-card-body">
                  <div style={{ fontWeight:600, fontSize:'0.85rem', marginBottom:'0.2rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</div>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:'0.25rem', flexWrap:'wrap' }}>
                    <span style={{ fontWeight:800, fontSize:'0.9rem', color:'var(--clr-primary)', fontFamily:'var(--font-mono)' }}>
                      {Number(p.price).toLocaleString()} <span style={{ fontSize:'0.65rem' }}>FCFA</span>
                    </span>
                    <span className={`badge ${p.stock > 0 ? 'badge-success' : 'badge-error'}`} style={{ fontSize:'0.62rem' }}>
                      {p.stock > 0 ? `${p.stock}` : '0'}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
