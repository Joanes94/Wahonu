import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { shopAPI, productAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Search, ShoppingBag, User, LogIn, LogOut, X } from 'lucide-react';
import CartIcon from '../../components/layout/CartIcon';
import MessageIcon      from '../../components/layout/MessageIcon';
import NotificationBell from '../../components/layout/NotificationBell';

const CATEGORIES = [
  { value:'mode',         label:'Mode',          emoji:'👗' },
  { value:'electronique', label:'Électronique',   emoji:'📱' },
  { value:'alimentation', label:'Alimentation',   emoji:'🥘' },
  { value:'beaute',       label:'Beauté',         emoji:'💄' },
  { value:'maison',       label:'Maison',         emoji:'🏠' },
  { value:'artisanat',    label:'Artisanat',      emoji:'🎨' },
  { value:'agriculture',  label:'Agriculture',    emoji:'🌱' },
  { value:'services',     label:'Services',       emoji:'🔧' },
  { value:'informatique', label:'Informatique',   emoji:'💻' },
  { value:'sport',        label:'Sport',          emoji:'⚽' },
  { value:'autre',        label:'Autre',          emoji:'📦' },
];

const CAT_EMOJI = Object.fromEntries(CATEGORIES.map(c => [c.value, c.emoji]));

function Navbar() {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
  };

  const dashboardLink = user?.role === 'vendor' ? '/vendor'
    : user?.role === 'admin' ? '/admin'
    : '/profile';

  return (
    <nav style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', position:'sticky', top:0, zIndex:100 }}>
      <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between', height:60 }}>
        <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.5rem', textDecoration:'none' }}>
          <div style={{ width:32, height:32, borderRadius:8, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <ShoppingBag size={16} color="#fff" />
          </div>
          <span style={{ fontWeight:800, fontSize:'1.2rem', color:'var(--clr-text)' }}>Wahonù</span>
        </Link>

        <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
          <CartIcon />
          {user && <MessageIcon />}
          {user && <NotificationBell />}
          {user ? (
            <>
              {(user.role === 'client' || user.role === 'admin') && (
                <Link to="/orders" className="btn btn-ghost btn-sm" style={{ fontSize:'0.78rem' }}>
                  Commandes
                </Link>
              )}
              <Link to={dashboardLink} className="btn btn-ghost btn-sm">
                <User size={14} /> Mon espace
              </Link>
              <button onClick={handleLogout} className="btn btn-ghost btn-sm" style={{ color:'var(--clr-error)' }}>
                <LogOut size={14} /> Déco
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm"><LogIn size={14} /> Connexion</Link>
              <Link to="/register" className="btn btn-primary btn-sm">S'inscrire</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default function HomePage() {
  const [shops, setShops]       = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [category, setCategory] = useState('');
  const [totalProducts, setTotalProducts] = useState(0);

  const fetchData = useCallback(async (searchVal, catVal) => {
    setLoading(true);
    try {
      const params = { limit: 12, in_stock: 'true' };
      if (searchVal) params.search = searchVal;
      if (catVal)    params.category = catVal;

      const [sRes, pRes] = await Promise.all([
        shopAPI.getShops({ ...params, limit: 6 }),
        productAPI.getProducts(params),
      ]);
      setShops(sRes.data.data);
      setProducts(pRes.data.data);
      setTotalProducts(pRes.data.pagination?.total || 0);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Chargement initial
  useEffect(() => { fetchData('', ''); }, [fetchData]);

  // Re-fetch quand catégorie change
  useEffect(() => { fetchData(search, category); }, [category]);

  const handleSearch = (e) => {
    e.preventDefault();
    const val = searchInput.trim();
    setSearch(val);
    fetchData(val, category);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearch('');
    fetchData('', category);
  };

  const handleCategoryClick = (val) => {
    const newCat = val === category ? '' : val; // toggle
    setCategory(newCat);
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      <Navbar />

      {/* Hero */}
      <div style={{ background:'linear-gradient(160deg, var(--clr-secondary) 0%, #2d1b69 50%, #3d2080 100%)', padding:'3rem 0 4rem', position:'relative', overflow:'hidden' }}>
        <div style={{ position:'absolute', top:'-40px', right:'-40px', width:300, height:300, borderRadius:'50%', background:'rgba(255,107,53,0.08)' }} />
        <div style={{ position:'absolute', bottom:'-60px', left:'-60px', width:250, height:250, borderRadius:'50%', background:'rgba(255,107,53,0.05)' }} />
        <div className="container" style={{ position:'relative', zIndex:1, textAlign:'center' }}>
          <span style={{ display:'inline-block', background:'rgba(255,107,53,0.2)', color:'var(--clr-accent)', border:'1px solid rgba(255,107,53,0.3)', borderRadius:'var(--radius-full)', padding:'0.3rem 1rem', fontSize:'0.8rem', fontWeight:600, marginBottom:'1rem' }}>
            🌍 L'Afrique commerce ensemble
          </span>
          <h1 style={{ color:'#fff', fontSize:'clamp(1.75rem, 5vw, 3rem)', fontWeight:900, marginBottom:'1rem', lineHeight:1.2 }}>
            Achetez et vendez<br />
            <span style={{ color:'var(--clr-accent)' }}>localement</span> avec Wahonù
          </h1>
          <p style={{ color:'rgba(255,255,255,0.7)', fontSize:'1rem', marginBottom:'2rem', maxWidth:500, margin:'0 auto 2rem' }}>
            Des milliers de boutiques africaines en ligne.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch} style={{ maxWidth:560, margin:'0 auto', display:'flex', gap:'0.5rem', background:'rgba(255,255,255,0.1)', backdropFilter:'blur(10px)', borderRadius:'var(--radius-xl)', padding:'0.5rem', border:'1px solid rgba(255,255,255,0.15)' }}>
            <div style={{ flex:1, position:'relative', display:'flex', alignItems:'center' }}>
              <Search size={16} style={{ position:'absolute', left:'0.75rem', color:'rgba(255,255,255,0.5)', flexShrink:0 }} />
              <input
                value={searchInput}
                onChange={e => setSearchInput(e.target.value)}
                placeholder="Rechercher produits, boutiques…"
                style={{ flex:1, background:'transparent', border:'none', outline:'none', color:'#fff', fontSize:'0.9rem', padding:'0.5rem 2rem 0.5rem 2.25rem' }}
              />
              {searchInput && (
                <button type="button" onClick={clearSearch} style={{ position:'absolute', right:'0.25rem', background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,0.5)', padding:'0.25rem', display:'flex' }}>
                  <X size={14} />
                </button>
              )}
            </div>
            <button type="submit" className="btn btn-primary btn-sm" style={{ flexShrink:0 }}>
              Rechercher
            </button>
          </form>

          {/* Résumé recherche active */}
          {(search || category) && (
            <div style={{ marginTop:'1rem', color:'rgba(255,255,255,0.7)', fontSize:'0.85rem' }}>
              {totalProducts} résultat{totalProducts > 1 ? 's' : ''}
              {search && <> pour « <strong style={{ color:'#fff' }}>{search}</strong> »</>}
              {category && <> dans <strong style={{ color:'var(--clr-accent)' }}>{CATEGORIES.find(c=>c.value===category)?.label}</strong></>}
              <button onClick={() => { setSearchInput(''); setSearch(''); setCategory(''); fetchData('',''); }} style={{ marginLeft:'0.75rem', background:'rgba(255,255,255,0.15)', border:'none', borderRadius:'var(--radius-full)', padding:'0.15rem 0.6rem', color:'#fff', fontSize:'0.75rem', cursor:'pointer' }}>
                <X size={10} style={{ marginRight:3 }} />Effacer
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Categories bar */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', padding:'0.75rem 0', position:'sticky', top:60, zIndex:99 }}>
        <div className="container">
          <div style={{ display:'flex', gap:'0.5rem', overflowX:'auto', paddingBottom:'2px' }}>
            <button
              onClick={() => handleCategoryClick('')}
              style={{ flexShrink:0, padding:'0.4rem 0.875rem', borderRadius:'var(--radius-full)', border:`1.5px solid ${category==='' ? 'var(--clr-primary)' : 'var(--clr-border)'}`, background:category==='' ? 'var(--clr-primary)' : 'transparent', color:category==='' ? '#fff' : 'var(--clr-text-secondary)', fontWeight:600, fontSize:'0.8rem', cursor:'pointer', transition:'all 0.2s', whiteSpace:'nowrap' }}
            >
              Tout
            </button>
            {CATEGORIES.map(c => (
              <button
                key={c.value}
                onClick={() => handleCategoryClick(c.value)}
                style={{ flexShrink:0, padding:'0.4rem 0.875rem', borderRadius:'var(--radius-full)', border:`1.5px solid ${category===c.value ? 'var(--clr-primary)' : 'var(--clr-border)'}`, background:category===c.value ? 'var(--clr-primary)' : 'transparent', color:category===c.value ? '#fff' : 'var(--clr-text-secondary)', fontWeight:600, fontSize:'0.8rem', cursor:'pointer', transition:'all 0.2s', whiteSpace:'nowrap' }}
              >
                {c.emoji} {c.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="container" style={{ padding:'2rem 1rem' }}>

        {/* Shops */}
        {!search && (
          <>
            <h2 style={{ fontSize:'1.2rem', fontWeight:800, marginBottom:'1.25rem' }}>🏪 Boutiques à découvrir</h2>
            {loading ? (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:'0.875rem', marginBottom:'2.5rem' }}>
                {[...Array(6)].map((_,i) => <div key={i} className="skeleton" style={{ height:140, borderRadius:'var(--radius-lg)' }} />)}
              </div>
            ) : shops.length === 0 ? (
              <div className="empty-state" style={{ marginBottom:'2rem' }}>
                <div className="empty-state-icon">🏪</div>
                <h3>Aucune boutique trouvée</h3>
              </div>
            ) : (
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:'0.875rem', marginBottom:'2.5rem' }}>
                {shops.map(shop => (
                  <Link key={shop.id} to={`/shop/${shop.slug}`} className="shop-card" style={{ textDecoration:'none' }}>
                    <div className="shop-card-banner" style={{ background: shop.banner_url ? `url(${shop.banner_url}) center/cover` : 'linear-gradient(135deg, var(--clr-secondary), #4F46E5)', height:80, position:'relative' }}>
                      <div style={{ position:'absolute', bottom:-18, left:'1rem', width:36, height:36, borderRadius:8, background: shop.logo_url ? `url(${shop.logo_url}) center/cover` : 'var(--clr-primary)', border:'2px solid #fff', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700, fontSize:'0.875rem' }}>
                        {!shop.logo_url && shop.name[0]}
                      </div>
                    </div>
                    <div style={{ padding:'1.5rem 0.875rem 0.875rem' }}>
                      <div style={{ fontWeight:700, fontSize:'0.875rem', marginBottom:'0.15rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{shop.name}</div>
                      <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)' }}>{shop.product_count||0} produits</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}

        {/* Products */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.25rem', flexWrap:'wrap', gap:'0.5rem' }}>
          <h2 style={{ fontSize:'1.2rem', fontWeight:800 }}>
            📦 {search ? `Résultats pour "${search}"` : category ? `${CAT_EMOJI[category]} ${CATEGORIES.find(c=>c.value===category)?.label}` : 'Produits disponibles'}
          </h2>
          {totalProducts > 0 && <span style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>{totalProducts} produit{totalProducts > 1 ? 's' : ''}</span>}
        </div>

        {loading ? (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:'0.875rem' }}>
            {[...Array(8)].map((_,i) => <div key={i} className="skeleton" style={{ height:220, borderRadius:'var(--radius-lg)' }} />)}
          </div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3>Aucun produit trouvé</h3>
            <p style={{ fontSize:'0.875rem' }}>Essayez une autre recherche ou catégorie.</p>
            <button onClick={() => { setSearchInput(''); setSearch(''); setCategory(''); fetchData('',''); }} className="btn btn-outline btn-sm" style={{ marginTop:'1rem' }}>
              Voir tous les produits
            </button>
          </div>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(160px, 1fr))', gap:'0.875rem' }}>
            {products.map(p => (
              <Link key={p.id} to={`/product/${p.id}`} className="product-card" style={{ textDecoration:'none' }}>
                <div style={{ aspectRatio:'1', background:'var(--clr-surface-2)', overflow:'hidden', position:'relative' }}>
                  {p.image_url
                    ? <img src={p.image_url} alt={p.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                    : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'2.5rem' }}>{CAT_EMOJI[p.category]||'📦'}</div>
                  }
                  {p.stock <= 3 && p.stock > 0 && (
                    <span style={{ position:'absolute', top:6, right:6, background:'#F59E0B', color:'#fff', fontSize:'0.65rem', fontWeight:700, padding:'0.15rem 0.4rem', borderRadius:4 }}>
                      Plus que {p.stock}
                    </span>
                  )}
                </div>
                <div className="product-card-body">
                  <div className="product-card-name truncate" style={{ fontSize:'0.85rem', marginBottom:'0.2rem' }}>{p.name}</div>
                  <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)', marginBottom:'0.4rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.shop_name}</div>
                  <div className="product-card-price" style={{ fontSize:'0.95rem' }}>{Number(p.price).toLocaleString()} <span style={{ fontSize:'0.7rem', fontWeight:600 }}>FCFA</span></div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer style={{ background:'var(--clr-secondary)', color:'rgba(255,255,255,0.5)', padding:'2rem 0', marginTop:'3rem', textAlign:'center', fontSize:'0.8rem' }}>
        <div className="container">
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'0.5rem', marginBottom:'0.5rem' }}>
            <div style={{ width:28, height:28, borderRadius:7, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ShoppingBag size={14} color="#fff" />
            </div>
            <span style={{ color:'#fff', fontWeight:800, fontSize:'1.1rem' }}>Wahonù</span>
          </div>
          <p>L'Afrique commerce ensemble. © 2026 Wahonù.</p>
        </div>
      </footer>
    </div>
  );
}
