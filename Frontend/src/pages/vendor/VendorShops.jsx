import { useState, useEffect } from 'react';
import { shopAPI } from '../../services/api';
import { Plus, Edit2, Trash2, Image, Store, MapPin, Tag, X, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = ['mode','electronique','alimentation','beaute','maison','artisanat','agriculture','services','informatique','sport','autre'];

function ShopModal({ shop, onClose, onSaved }) {
  const editing = !!shop?.id;
  const [form, setForm] = useState({ name: shop?.name||'', description: shop?.description||'', location: shop?.location||'', category: shop?.category||'' });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!form.name.trim()) errs.name = 'Nom requis';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      if (editing) {
        const res = await shopAPI.updateShop(shop.id, form);
        onSaved(res.data.data, true);
        toast.success('Boutique mise à jour.');
      } else {
        const res = await shopAPI.createShop(form);
        onSaved(res.data.data, false);
        toast.success('Boutique créée ! 🎉');
      }
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur.');
    } finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>{editing ? 'Modifier la boutique' : 'Nouvelle boutique'}</h3>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)' }}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            <div className="form-group">
              <label className="form-label">Nom de la boutique *</label>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name:e.target.value }))} placeholder="Ma Super Boutique" className={`form-input ${errors.name ? 'error' : ''}`} />
              {errors.name && <span className="form-error">⚠ {errors.name}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea value={form.description} onChange={e => setForm(p => ({ ...p, description:e.target.value }))} placeholder="Décrivez votre boutique…" className="form-textarea" rows={3} />
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem' }}>
              <div className="form-group">
                <label className="form-label">Localisation</label>
                <input value={form.location} onChange={e => setForm(p => ({ ...p, location:e.target.value }))} placeholder="Cotonou, Bénin" className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label">Catégorie</label>
                <select value={form.category} onChange={e => setForm(p => ({ ...p, category:e.target.value }))} className="form-select">
                  <option value="">Choisir</option>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
                </select>
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-ghost">Annuler</button>
            <button type="submit" disabled={loading} className="btn btn-primary">
              {loading ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'0.875rem', height:'0.875rem' }} /> Enregistrement…</> : editing ? 'Mettre à jour' : 'Créer la boutique'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function UploadModal({ shop, type, onClose, onUploaded }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleUpload = async () => {
    if (!file) return toast.error('Sélectionnez un fichier.');
    const fd = new FormData();
    fd.append(type === 'logo' ? 'logo' : 'banner', file);
    setLoading(true);
    try {
      const fn = type === 'logo' ? shopAPI.updateLogo : shopAPI.updateBanner;
      const res = await fn(shop.id, fd);
      onUploaded(res.data.data);
      toast.success(`${type === 'logo' ? 'Logo' : 'Bannière'} mis à jour.`);
      onClose();
    } catch { toast.error('Erreur upload.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h3>Changer le {type === 'logo' ? 'logo' : 'la bannière'}</h3>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)' }}><X size={20} /></button>
        </div>
        <div className="modal-body">
          <label style={{ display:'block', border:'2px dashed var(--clr-border)', borderRadius:'var(--radius-lg)', padding:'2rem', textAlign:'center', cursor:'pointer', transition:'border-color 0.2s', background: preview ? 'none' : 'var(--clr-surface-2)' }}>
            {preview ? (
              <img src={preview} alt="preview" style={{ maxHeight:180, borderRadius:'var(--radius-md)', objectFit:'cover', margin:'0 auto' }} />
            ) : (
              <>
                <Upload size={28} style={{ color:'var(--clr-text-muted)', marginBottom:'0.5rem' }} />
                <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.875rem', margin:0 }}>Cliquez pour sélectionner une image</p>
                <p style={{ color:'var(--clr-text-muted)', fontSize:'0.75rem', marginTop:'0.25rem' }}>JPG, PNG, WebP — Max 5MB</p>
              </>
            )}
            <input type="file" accept="image/*" onChange={handleFile} style={{ display:'none' }} />
          </label>
        </div>
        <div className="modal-footer">
          <button onClick={onClose} className="btn btn-ghost">Annuler</button>
          <button onClick={handleUpload} disabled={!file || loading} className="btn btn-primary">
            {loading ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'0.875rem', height:'0.875rem' }} /> Upload…</> : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteModal({ shop, onClose, onDeleted }) {
  const [loading, setLoading] = useState(false);
  const handleDelete = async () => {
    setLoading(true);
    try {
      await shopAPI.deleteShop(shop.id);
      onDeleted(shop.id);
      toast.success('Boutique supprimée.');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur.');
    } finally { setLoading(false); }
  };
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:400 }}>
        <div className="modal-body" style={{ textAlign:'center', padding:'2rem 1.5rem' }}>
          <div style={{ width:64, height:64, borderRadius:'50%', background:'#FEE2E2', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1rem' }}>
            <Trash2 size={28} color="#EF4444" />
          </div>
          <h3 style={{ marginBottom:'0.5rem' }}>Supprimer la boutique ?</h3>
          <p style={{ color:'var(--clr-text-secondary)', fontSize:'0.875rem' }}>
            Cette action supprimera définitivement <strong>{shop.name}</strong> et tous ses produits. Impossible d'annuler.
          </p>
        </div>
        <div className="modal-footer" style={{ justifyContent:'center', gap:'1rem' }}>
          <button onClick={onClose} className="btn btn-ghost">Annuler</button>
          <button onClick={handleDelete} disabled={loading} className="btn btn-danger">
            {loading ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'0.875rem', height:'0.875rem' }} /> Suppression…</> : 'Supprimer'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VendorShops() {
  const [shops, setShops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // { type: 'create'|'edit'|'delete'|'logo'|'banner', shop? }

  useEffect(() => {
    shopAPI.getMyShops()
      .then(r => setShops(r.data.data))
      .finally(() => setLoading(false));
  }, []);

  const handleSaved = (shop, isEdit) => {
    if (isEdit) setShops(s => s.map(x => x.id === shop.id ? shop : x));
    else setShops(s => [shop, ...s]);
  };

  if (loading) return <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>{[...Array(3)].map((_, i) => <div key={i} className="skeleton" style={{ height:160, borderRadius:'var(--radius-xl)' }} />)}</div>;

  return (
    <div className="fade-in">
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'1.5rem' }}>
        <div>
          <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.2rem' }}>Mes boutiques</h1>
          <p style={{ color:'var(--clr-text-muted)', fontSize:'0.85rem' }}>{shops.length}/3 boutiques créées</p>
        </div>
        {shops.length < 3 && (
          <button onClick={() => setModal({ type:'create' })} className="btn btn-primary btn-sm">
            <Plus size={16} /> Nouvelle boutique
          </button>
        )}
      </div>

      {/* Progress bar */}
      <div style={{ background:'var(--clr-surface-2)', borderRadius:'var(--radius-full)', height:6, marginBottom:'1.5rem', overflow:'hidden' }}>
        <div style={{ height:'100%', width:`${(shops.length/3)*100}%`, background:'var(--clr-primary)', borderRadius:'var(--radius-full)', transition:'width 0.5s' }} />
      </div>

      {shops.length === 0 ? (
        <div style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-xl)', border:'2px dashed var(--clr-border)', padding:'3rem', textAlign:'center' }}>
          <div style={{ fontSize:'4rem', marginBottom:'1rem' }}>🏪</div>
          <h3 style={{ marginBottom:'0.5rem' }}>Aucune boutique</h3>
          <p style={{ color:'var(--clr-text-muted)', fontSize:'0.875rem', marginBottom:'1.5rem', maxWidth:300, margin:'0 auto 1.5rem' }}>
            Créez votre première boutique pour commencer à vendre sur Wahonù.
          </p>
          <button onClick={() => setModal({ type:'create' })} className="btn btn-primary"><Plus size={16} /> Créer ma première boutique</button>
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
          {shops.map(shop => (
            <div key={shop.id} className="card">
              {/* Banner */}
              <div style={{ height:100, background: shop.banner_url ? `url(${shop.banner_url}) center/cover` : 'linear-gradient(135deg, var(--clr-secondary), #4F46E5)', position:'relative' }}>
                <button onClick={() => setModal({ type:'banner', shop })} style={{ position:'absolute', top:8, right:8, background:'rgba(0,0,0,0.4)', border:'none', borderRadius:'var(--radius-sm)', padding:'0.25rem 0.5rem', color:'#fff', cursor:'pointer', fontSize:'0.7rem', display:'flex', alignItems:'center', gap:'0.25rem' }}>
                  <Image size={12} /> Changer
                </button>
                {/* Logo */}
                <div style={{ position:'absolute', bottom:-22, left:16, width:44, height:44, borderRadius:'var(--radius-md)', background: shop.logo_url ? `url(${shop.logo_url}) center/cover` : 'var(--clr-primary)', border:'3px solid var(--clr-surface)', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700, fontSize:'1.1rem', cursor:'pointer' }} onClick={() => setModal({ type:'logo', shop })}>
                  {!shop.logo_url && shop.name[0]}
                </div>
              </div>

              <div className="card-body" style={{ paddingTop:'1.75rem' }}>
                <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:'0.5rem', marginBottom:'0.5rem' }}>
                  <div>
                    <h3 style={{ fontSize:'1rem', fontWeight:700, marginBottom:'0.2rem' }}>{shop.name}</h3>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', flexWrap:'wrap' }}>
                      {shop.category && <span style={{ display:'flex', alignItems:'center', gap:'0.25rem', fontSize:'0.75rem', color:'var(--clr-text-muted)' }}><Tag size={11} />{shop.category}</span>}
                      {shop.location && <span style={{ display:'flex', alignItems:'center', gap:'0.25rem', fontSize:'0.75rem', color:'var(--clr-text-muted)' }}><MapPin size={11} />{shop.location}</span>}
                    </div>
                  </div>
                  <span className={`badge ${shop.is_suspended ? 'badge-error' : shop.is_active ? 'badge-success' : 'badge-neutral'}`}>
                    {shop.is_suspended ? '⛔ Suspendue' : shop.is_active ? '✅ Active' : '○ Inactive'}
                  </span>
                </div>

                {shop.description && <p style={{ fontSize:'0.8rem', color:'var(--clr-text-secondary)', marginBottom:'0.75rem', lineHeight:1.5 }}>{shop.description}</p>}

                <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
                  <button onClick={() => setModal({ type:'edit', shop })} className="btn btn-ghost btn-sm"><Edit2 size={13} /> Modifier</button>
                  <button onClick={() => setModal({ type:'logo', shop })} className="btn btn-ghost btn-sm"><Image size={13} /> Logo</button>
                  <button onClick={() => setModal({ type:'banner', shop })} className="btn btn-ghost btn-sm"><Image size={13} /> Bannière</button>
                  <button onClick={() => setModal({ type:'delete', shop })} className="btn btn-sm" style={{ marginLeft:'auto', background:'#FEE2E2', color:'#DC2626', border:'none' }}><Trash2 size={13} /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {(modal?.type === 'create' || modal?.type === 'edit') && (
        <ShopModal shop={modal.shop} onClose={() => setModal(null)} onSaved={handleSaved} />
      )}
      {(modal?.type === 'logo' || modal?.type === 'banner') && (
        <UploadModal shop={modal.shop} type={modal.type} onClose={() => setModal(null)} onUploaded={s => setShops(p => p.map(x => x.id === s.id ? s : x))} />
      )}
      {modal?.type === 'delete' && (
        <DeleteModal shop={modal.shop} onClose={() => setModal(null)} onDeleted={id => setShops(s => s.filter(x => x.id !== id))} />
      )}
    </div>
  );
}
