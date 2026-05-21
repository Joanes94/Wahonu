import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import { User, Lock, Trash2, Upload, CheckCircle, ArrowLeft, ShoppingBag, LogOut, Store, Package } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ClientProfile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');
  const [profileLoading, setProfileLoading] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [profile, setProfile] = useState({ full_name: user?.full_name||'', phone: user?.phone||'', age: user?.age||'', gender: user?.gender||'' });
  const [pwd, setPwd] = useState({ current_password:'', new_password:'', password_confirm:'' });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar_url||null);
  const [pwdErrors, setPwdErrors] = useState({});
  const [deleteConfirm, setDeleteConfirm] = useState('');

  const initials = user?.full_name?.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase() || 'C';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleAvatarChange = (e) => {
    const f = e.target.files[0];
    if (f) { setAvatarFile(f); setAvatarPreview(URL.createObjectURL(f)); }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    try {
      const fd = new FormData();
      Object.entries(profile).forEach(([k,v]) => { if (v) fd.append(k, v); });
      if (avatarFile) fd.append('avatar', avatarFile);
      const res = await authAPI.updateProfile(fd);
      updateUser(res.data.data);
      toast.success('Profil mis à jour.');
      setAvatarFile(null);
    } catch (err) { toast.error(err.response?.data?.message || 'Erreur.'); }
    finally { setProfileLoading(false); }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!pwd.current_password) errs.current_password = 'Requis';
    if (!pwd.new_password) errs.new_password = 'Requis';
    else if (pwd.new_password.length < 8) errs.new_password = 'Min 8 caractères';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(pwd.new_password)) errs.new_password = 'Doit contenir min/maj/chiffre';
    if (pwd.new_password !== pwd.password_confirm) errs.password_confirm = 'Mots de passe différents';
    if (Object.keys(errs).length) return setPwdErrors(errs);
    setPwdLoading(true);
    try {
      await authAPI.changePassword(pwd);
      toast.success('Mot de passe modifié. Reconnexion…');
      setPwd({ current_password:'', new_password:'', password_confirm:'' });
      setTimeout(() => logout(), 2000);
    } catch (err) { toast.error(err.response?.data?.message || 'Erreur.'); }
    finally { setPwdLoading(false); }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'SUPPRIMER') return toast.error('Tapez SUPPRIMER pour confirmer.');
    if (!pwd.current_password) return toast.error('Mot de passe requis.');
    try {
      await authAPI.deleteAccount(pwd.current_password);
      await logout();
      navigate('/');
    } catch (err) { toast.error(err.response?.data?.message || 'Mot de passe incorrect.'); }
  };

  const tabs = [
    { id:'profile',  icon: User,   label:'Profil'   },
    { id:'security', icon: Lock,   label:'Sécurité' },
    { id:'danger',   icon: Trash2, label:'Compte'   },
  ];

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      {/* Topbar */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', height:60, display:'flex', alignItems:'center' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.5rem', textDecoration:'none' }}>
            <div style={{ width:32, height:32, borderRadius:8, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ShoppingBag size={16} color="#fff" />
            </div>
            <span style={{ fontWeight:800, fontSize:'1.1rem', color:'var(--clr-text)' }}>Wahonù</span>
          </Link>
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
            <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.375rem', fontSize:'0.85rem', color:'var(--clr-text-secondary)', textDecoration:'none', fontWeight:500, padding:'0.4rem 0.75rem', borderRadius:'var(--radius-md)', border:'1px solid var(--clr-border)' }}>
              <ArrowLeft size={14}/> Boutiques
            </Link>
            <button onClick={handleLogout} style={{ display:'flex', alignItems:'center', gap:'0.375rem', fontSize:'0.85rem', color:'var(--clr-error)', background:'#FFF1F2', border:'1px solid #FECDD3', fontWeight:600, cursor:'pointer', padding:'0.4rem 0.75rem', borderRadius:'var(--radius-md)' }}>
              <LogOut size={14}/> Déconnexion
            </button>
          </div>
        </div>
      </div>

      <div className="container" style={{ padding:'2rem 1rem', maxWidth:600 }}>

        {/* En-tête profil */}
        <div style={{ display:'flex', alignItems:'center', gap:'1rem', marginBottom:'1.75rem', padding:'1.25rem', background:'var(--clr-surface)', borderRadius:'var(--radius-xl)', border:'1px solid var(--clr-border)' }}>
          <div style={{ position:'relative' }}>
            {avatarPreview
              ? <img src={avatarPreview} alt="avatar" style={{ width:64, height:64, borderRadius:'50%', objectFit:'cover', border:'3px solid var(--clr-border)' }} />
              : <div className="avatar avatar-lg">{initials}</div>
            }
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontWeight:800, fontSize:'1.1rem', marginBottom:'0.15rem' }}>{user?.full_name}</div>
            <div style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)', marginBottom:'0.4rem' }}>{user?.email}</div>
            <span className="badge badge-info" style={{ fontSize:'0.7rem' }}>🛒 Client</span>
          </div>
        </div>

        {/* Raccourcis */}
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem', marginBottom:'1.5rem' }}>
          <Link to="/" style={{ textDecoration:'none', display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.875rem', background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--clr-border)', color:'var(--clr-text)' }}>
            <div style={{ width:36, height:36, borderRadius:'var(--radius-sm)', background:'var(--clr-primary-light)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Store size={18} color="var(--clr-primary)" />
            </div>
            <div>
              <div style={{ fontWeight:600, fontSize:'0.85rem' }}>Boutiques</div>
              <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)' }}>Explorer</div>
            </div>
          </Link>
          <Link to="/" style={{ textDecoration:'none', display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.875rem', background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--clr-border)', color:'var(--clr-text)' }}>
            <div style={{ width:36, height:36, borderRadius:'var(--radius-sm)', background:'#F0F9FF', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Package size={18} color="#0EA5E9" />
            </div>
            <div>
              <div style={{ fontWeight:600, fontSize:'0.85rem' }}>Produits</div>
              <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)' }}>Tous les produits</div>
            </div>
          </Link>
        </div>

        {/* Tabs */}
        <div style={{ display:'flex', gap:'0.25rem', background:'var(--clr-surface-2)', padding:'0.25rem', borderRadius:'var(--radius-lg)', marginBottom:'1.5rem' }}>
          {tabs.map(({ id, icon:Icon, label }) => (
            <button key={id} onClick={() => setTab(id)} style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'0.4rem', padding:'0.5rem', borderRadius:'var(--radius-md)', border:'none', cursor:'pointer', fontSize:'0.85rem', fontWeight: tab===id ? 700 : 500, background: tab===id ? 'var(--clr-surface)' : 'transparent', color: tab===id ? 'var(--clr-text)' : 'var(--clr-text-muted)', boxShadow: tab===id ? 'var(--shadow-sm)' : 'none', transition:'all 0.2s' }}>
              <Icon size={15}/>{label}
            </button>
          ))}
        </div>

        {/* Profile tab */}
        {tab === 'profile' && (
          <div className="card fade-in">
            <div className="card-body">
              <div style={{ display:'flex', alignItems:'center', gap:'0.875rem', marginBottom:'1.25rem', padding:'0.875rem', background:'var(--clr-surface-2)', borderRadius:'var(--radius-md)' }}>
                <div style={{ position:'relative' }}>
                  {avatarPreview
                    ? <img src={avatarPreview} alt="avatar" style={{ width:52, height:52, borderRadius:'50%', objectFit:'cover' }} />
                    : <div className="avatar avatar-md">{initials}</div>
                  }
                  <label style={{ position:'absolute', bottom:0, right:0, width:22, height:22, borderRadius:'50%', background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', border:'2px solid var(--clr-surface)' }}>
                    <Upload size={10} color="#fff"/>
                    <input type="file" accept="image/*" onChange={handleAvatarChange} style={{ display:'none' }}/>
                  </label>
                </div>
                <div style={{ fontSize:'0.8rem', color:'var(--clr-text-secondary)' }}>
                  Cliquez sur l'icône pour changer votre photo
                </div>
              </div>
              <form onSubmit={handleProfileSave} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
                <div className="form-group">
                  <label className="form-label">Nom complet</label>
                  <input value={profile.full_name} onChange={e => setProfile(p => ({ ...p, full_name:e.target.value }))} className="form-input"/>
                </div>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem' }}>
                  <div className="form-group">
                    <label className="form-label">Genre</label>
                    <select value={profile.gender} onChange={e => setProfile(p => ({ ...p, gender:e.target.value }))} className="form-select">
                      <option value="">—</option>
                      <option value="homme">Homme</option>
                      <option value="femme">Femme</option>
                      <option value="autre">Autre</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Âge</label>
                    <input type="number" value={profile.age} onChange={e => setProfile(p => ({ ...p, age:e.target.value }))} min="16" className="form-input"/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Téléphone</label>
                  <input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone:e.target.value }))} placeholder="+229 97 00 00 00" className="form-input"/>
                </div>
                <button type="submit" disabled={profileLoading} className="btn btn-primary" style={{ alignSelf:'flex-start' }}>
                  {profileLoading ? 'Enregistrement…' : <><CheckCircle size={15}/> Enregistrer</>}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Security tab */}
        {tab === 'security' && (
          <div className="card fade-in">
            <div className="card-header"><h3 style={{ fontSize:'1rem', margin:0 }}>Changer le mot de passe</h3></div>
            <div className="card-body">
              <form onSubmit={handlePasswordSave} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
                {[
                  { key:'current_password', label:'Mot de passe actuel',    placeholder:'Votre mot de passe actuel' },
                  { key:'new_password',     label:'Nouveau mot de passe',    placeholder:'Min. 8 caractères'        },
                  { key:'password_confirm', label:'Confirmer',               placeholder:'Confirmer le nouveau mot de passe' },
                ].map(({ key, label, placeholder }) => (
                  <div key={key} className="form-group">
                    <label className="form-label">{label}</label>
                    <input type="password" value={pwd[key]} onChange={e => { setPwd(p => ({ ...p, [key]:e.target.value })); setPwdErrors(p => ({ ...p, [key]:'' })); }} placeholder={placeholder} className={`form-input ${pwdErrors[key] ? 'error' : ''}`}/>
                    {pwdErrors[key] && <span className="form-error">⚠ {pwdErrors[key]}</span>}
                  </div>
                ))}
                <button type="submit" disabled={pwdLoading} className="btn btn-primary" style={{ alignSelf:'flex-start' }}>
                  {pwdLoading ? 'Modification…' : 'Modifier le mot de passe'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Danger tab */}
        {tab === 'danger' && (
          <div className="card fade-in" style={{ border:'1.5px solid #FECDD3' }}>
            <div className="card-header" style={{ background:'#FFF1F2' }}>
              <h3 style={{ fontSize:'1rem', margin:0, color:'#9F1239' }}>⚠️ Zone dangereuse</h3>
            </div>
            <div className="card-body">
              <p style={{ fontSize:'0.875rem', color:'var(--clr-text-secondary)', marginBottom:'1.25rem', lineHeight:1.6 }}>
                La suppression de votre compte est <strong>irréversible</strong>.
              </p>
              <div className="form-group" style={{ marginBottom:'0.75rem' }}>
                <label className="form-label">Mot de passe actuel</label>
                <input type="password" value={pwd.current_password} onChange={e => setPwd(p => ({ ...p, current_password:e.target.value }))} placeholder="Confirmer votre identité" className="form-input"/>
              </div>
              <div className="form-group" style={{ marginBottom:'1rem' }}>
                <label className="form-label">Tapez <strong>SUPPRIMER</strong> pour confirmer</label>
                <input value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} placeholder="SUPPRIMER" className="form-input" style={{ fontFamily:'var(--font-mono)' }}/>
              </div>
              <button onClick={handleDeleteAccount} className="btn btn-danger" disabled={deleteConfirm !== 'SUPPRIMER'}>
                <Trash2 size={15}/> Supprimer définitivement mon compte
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
