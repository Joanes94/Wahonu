import { useState, useEffect } from 'react';
import { productAPI, shopAPI } from '../../services/api';
import { Plus, Edit2, Trash2, X, Upload, Search, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = ['mode','electronique','alimentation','beaute','maison','artisanat','agriculture','services','informatique','sport','autre'];

function ProductModal({ product, shops, onClose, onSaved }) {
  const editing = !!product?.id;
  const [form, setForm] = useState({
    name: product?.name||'', description: product?.description||'',
    price: product?.price||'', stock: product?.stock||'',
    category: product?.category||'', shop_id: product?.shop_id||shops[0]?.id||'',
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(product?.image_url||null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Nom requis';
    if (!form.price || parseFloat(form.price) < 0) errs.price = 'Prix invalide';
    if (form.stock === '' || parseInt(form.stock) < 0) errs.stock = 'Stock invalide';
    if (!form.shop_id) errs.shop_id = 'Boutique requise';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => { if (v !== '') fd.append(k, v); });
      if (image) fd.append('image', image);

      if (editing) {
        const res = await productAPI.updateProduct(product.id, fd);
        onSaved(res.data.data, true);
        toast.success('Produit mis à jour.');
      } else {
        const res = await productAPI.createProduct(fd);
        onSaved(res.data.data, false);
        toast.success('Produit créé ! 📦');
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur.');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:560 }}>
        <div className="modal-header">
          <h3>{editing ? 'Modifier le produit' : 'Nouveau produit'}</h3>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)' }}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:'0.875rem' }}>
            {/* Image */}
            <div className="form-group">
              <label className="form-label">Image du produit</label>
              <label style={{ display:'flex', alignItems:'center', gap:'1rem', border:'2px dashed var(--clr-border)', borderRadius:'var(--radius-md)', padding:'0.875rem', cursor:'pointer', background:'var(--clr-surface-2)' }}>
                {preview ? (
                  <img src={preview} alt="preview" style={{ width:64, height:64, borderRadius:'var(--radius-sm)', objectFit:'cover', flexShrink:0 }} />
                ) : (
                  <div style={{ width:64, height:64, borderRadius:'var(--radius-sm)', background:'var(--clr-border)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                    <Upload size={20} color="var(--clr-text-muted)" />
                  </div>
                )}
                <div>
                  <div style={{ fontWeight:600, fontSize:'0.85rem', color:'var(--clr-text)' }}>Cliquer pour changer</div>
                  <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>JPG, PNG, WebP — Max 5MB</div>
                </div>
                <input type="file" accept="image/*" onChange={e => { const f=e.target.files[0]; if(f){setImage(f);setPreview(URL.createObjectURL(f));}}} style={{ display:'none' }} />
              </label>
            </div>

            <div className="form-group">
              <label className="form-label">Boutique *</label>
              <select value={form.shop_id} onChange={e => setForm(p => ({ ...p, shop_id:e.target.value }))} className={`form-select ${errors.shop_id ? 'error' : ''}`}>
                <option value="">Sélectionner une boutique</option>
                {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              {errors.shop_id && <span className="form-error">⚠ {errors.shop_id}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Nom du produit *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name:e.target.value }))} placeholder="Chemise en wax premium" className={`form-input ${errors.name ? 'error' : ''}`} />
              {errors.name && <span className="form-error">⚠ {errors.name}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description:e.target.value }))} placeholder="Décrivez votre produit…" className="form-textarea" rows={3} />
            </div>

            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Prix (FCFA) *</label>
                <input type="number" value={form.price} onChange={e => setForm(p => ({ ...p, price:e.target.value }))} placeholder="5000" min="0" step="100" className={`form-input ${errors.price ? 'error' : ''}`} />
                {errors.price && <span className="form-error">⚠ {errors.price}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Stock *</label>
                <input type="number" value={form.stock} onChange={e => setForm(p => ({ ...p, stock:e.target.value }))} placeholder="10" min="0" className={`form-input ${errors.stock ? 'error' : ''}`} />
                {errors.stock && <span className="form-error">⚠ {errors.stock}</span>}
              </div>
              <div className="form-group">
                <label className="form-label">Catégorie</label>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category:e.target.value }))} className="form-select">
                  <option value="">Aucune</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-ghost">Annuler</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'0.875rem', height:'0.875rem' }} /> Enregistrement…</> : editing ? 'Mettre à jour' : 'Créer le produit'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function VendorProducts() {
  const [products, setProducts] = useState([]);
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState('');
  const [filterShop, setFilterShop] = useState('');

  useEffect(() => {
    Promise.all([productAPI.getMyProducts(), shopAPI.getMyShops()])
      .then(([p, s]) => { setProducts(p.data.data); setShops(s.data.data); })
      .finally(() => setLoading(false));
  }, []);

  const handleSaved = (product, isEdit) => {
    if (isEdit) setProducts(p => p.map(x => x.id === product.id ? product : x));
    else setProducts(p => [product, ...p]);
  };

  const handleDelete = async (product) => {
    if (!confirm(`Supprimer "${product.name}" ?`)) return;
    try {
      await productAPI.deleteProduct(product.id);
      setProducts(p => p.filter(x => x.id !== product.id));
      toast.success('Produit supprimé.');
    } catch { toast.error('Erreur.'); }
  };

  const filtered = products.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search.toLowerCase());
    const matchShop = !filterShop || p.shop_id === filterShop;
    return matchSearch && matchShop;
  });

  if (loading) return <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>{[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height:80, borderRadius:'var(--radius-lg)' }} />)}</div>;

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.25rem' }}>
        <div>
          <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.2rem' }}>Mes produits</h1>
          <p style={{ color:'var(--clr-text-muted)', fontSize:'0.85rem' }}>{products.length} produit{products.length > 1 ? 's' : ''}</p>
        </div>
        {shops.length > 0 && (
          <button onClick={() => setModal({ type:'create' })} className="btn btn-primary btn-sm">
            <Plus size={16} /> Nouveau produit
          </button>
        )}
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:'0.75rem', marginBottom:'1.25rem', flexWrap:'wrap' }}>
        <div className="search-bar" style={{ flex:'1 1 200px', minWidth:0 }}>
          <Search size={16} className="search-icon" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher un produit…" className="form-input" style={{ paddingLeft:'2.75rem' }} />
        </div>
        {shops.length > 1 && (
          <select value={filterShop} onChange={e => setFilterShop(e.target.value)} className="form-select" style={{ width:'auto', minWidth:160 }}>
            <option value="">Toutes les boutiques</option>
            {shops.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
      </div>

      {shops.length === 0 ? (
        <div style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-xl)', border:'2px dashed var(--clr-border)', padding:'3rem', textAlign:'center' }}>
          <div style={{ fontSize:'3rem', marginBottom:'0.75rem' }}>🏪</div>
          <h3 style={{ marginBottom:'0.5rem' }}>Créez d'abord une boutique</h3>
          <p style={{ color:'var(--clr-text-muted)', fontSize:'0.875rem' }}>Les produits sont liés à une boutique.</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📦</div>
          <h3>{search ? 'Aucun résultat' : 'Aucun produit'}</h3>
          <p style={{ fontSize:'0.875rem', marginBottom:'1rem' }}>{search ? 'Modifiez votre recherche.' : 'Ajoutez votre premier produit.'}</p>
          {!search && <button onClick={() => setModal({ type:'create' })} className="btn btn-primary btn-sm"><Plus size={14} /> Ajouter un produit</button>}
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'0.625rem' }}>
          {filtered.map(product => (
            <div key={product.id} style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--clr-border)', padding:'0.875rem', display:'flex', alignItems:'center', gap:'0.875rem', transition:'box-shadow 0.2s' }}>
              {/* Image */}
              <div style={{ width:56, height:56, borderRadius:'var(--radius-sm)', background:'var(--clr-surface-2)', overflow:'hidden', flexShrink:0 }}>
                {product.image_url ? <img src={product.image_url} alt={product.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} /> : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1.5rem' }}>📦</div>}
              </div>
              {/* Info */}
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontWeight:700, fontSize:'0.9rem', marginBottom:'0.15rem' }} className="truncate">{product.name}</div>
                <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)', marginBottom:'0.25rem' }}>{product.shop_name} {product.category && `· ${product.category}`}</div>
                <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                  <span style={{ fontWeight:800, fontSize:'0.9rem', color:'var(--clr-primary)', fontFamily:'var(--font-mono)' }}>{Number(product.price).toLocaleString()} FCFA</span>
                  <span className={`badge ${product.stock > 5 ? 'badge-success' : product.stock > 0 ? 'badge-warning' : 'badge-error'}`} style={{ fontSize:'0.65rem' }}>
                    {product.stock > 0 ? `${product.stock} en stock` : 'Rupture'}
                  </span>
                </div>
              </div>
              {/* Actions */}
              <div style={{ display:'flex', gap:'0.375rem', flexShrink:0 }}>
                <button onClick={() => setModal({ type:'edit', product })} className="btn btn-ghost btn-sm"><Edit2 size={14} /></button>
                <button onClick={() => handleDelete(product)} style={{ padding:'0.4rem 0.6rem', borderRadius:'var(--radius-sm)', background:'#FEE2E2', color:'#DC2626', border:'none', cursor:'pointer' }}><Trash2 size={14} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modal && <ProductModal product={modal.product} shops={shops} onClose={() => setModal(null)} onSaved={handleSaved} />}
    </div>
  );
}
