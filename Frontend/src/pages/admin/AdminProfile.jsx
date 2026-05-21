import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import { User, Lock, Upload, CheckCircle, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function AdminProfile() {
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

  const initials = user?.full_name?.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase() || 'A';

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
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(pwd.new_password)) errs.new_password = 'Min/Maj/chiffre requis';
    if (pwd.new_password !== pwd.password_confirm) errs.password_confirm = 'Mots de passe différents';
    if (Object.keys(errs).length) return setPwdErrors(errs);
    setPwdLoading(true);
    try {
      await authAPI.changePassword(pwd);
      toast.success('Mot de passe modifié. Reconnexion…');
      setPwd({ current_password:'', new_password:'', password_confirm:'' });
      setTimeout(() => { logout(); navigate('/login'); }, 2000);
    } catch (err) { toast.error(err.response?.data?.message || 'Erreur.'); }
    finally { setPwdLoading(false); }
  };

  const tabs = [
    { id:'profile',  icon: User, label:'Profil'    },
    { id:'security', icon: Lock, label:'Sécurité'  },
  ];

  return (
    <div className="fade-in" style={{ maxWidth:600 }}>
      <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'1.5rem' }}>Mon profil</h1>

      {/* Carte identité admin */}
      <div style={{ display:'flex', alignItems:'center', gap:'1rem', padding:'1.25rem', background:'linear-gradient(135deg, #1a0a2e, #4F46E5)', borderRadius:'var(--radius-xl)', marginBottom:'1.5rem' }}>
        <div style={{ position:'relative' }}>
          {avatarPreview
            ? <img src={avatarPreview} alt="avatar" style={{ width:64, height:64, borderRadius:'50%', objectFit:'cover', border:'3px solid rgba(255,255,255,0.3)' }} />
            : <div style={{ width:64, height:64, borderRadius:'50%', background:'#7C3AED', display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:800, fontSize:'1.5rem', border:'3px solid rgba(255,255,255,0.3)' }}>{initials}</div>
          }
          <label style={{ position:'absolute', bottom:0, right:0, width:22, height:22, borderRadius:'50%', background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', border:'2px solid white' }}>
            <Upload size={10} color="#fff"/>
            <input type="file" accept="image/*" onChange={handleAvatarChange} style={{ display:'none' }}/>
          </label>
        </div>
        <div>
          <div style={{ color:'#fff', fontWeight:800, fontSize:'1.1rem' }}>{user?.full_name}</div>
          <div style={{ color:'rgba(255,255,255,0.6)', fontSize:'0.8rem', marginBottom:'0.4rem' }}>{user?.email}</div>
          <span style={{ background:'rgba(255,255,255,0.15)', color:'#fff', fontSize:'0.7rem', fontWeight:700, padding:'0.2rem 0.6rem', borderRadius:'999px', border:'1px solid rgba(255,255,255,0.2)' }}>
            👑 Administrateur
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', gap:'0.25rem', background:'var(--clr-surface-2)', padding:'0.25rem', borderRadius:'var(--radius-lg)', marginBottom:'1.5rem' }}>
        {tabs.map(({ id, icon:Icon, label }) => (
          <button key={id} onClick={() => setTab(id)} style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:'0.4rem', padding:'0.5rem', borderRadius:'var(--radius-md)', border:'none', cursor:'pointer', fontSize:'0.85rem', fontWeight: tab===id ? 700 : 500, background: tab===id ? 'var(--clr-surface)' : 'transparent', color: tab===id ? 'var(--clr-text)' : 'var(--clr-text-muted)', boxShadow: tab===id ? 'var(--shadow-sm)' : 'none', transition:'all 0.2s' }}>
            <Icon size={15}/>{label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <div className="card fade-in">
          <div className="card-body">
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

      {tab === 'security' && (
        <div className="card fade-in">
          <div className="card-header"><h3 style={{ fontSize:'1rem', margin:0 }}>Changer le mot de passe</h3></div>
          <div className="card-body">
            <form onSubmit={handlePasswordSave} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              {[
                { key:'current_password', label:'Mot de passe actuel',   placeholder:'Votre mot de passe actuel' },
                { key:'new_password',     label:'Nouveau mot de passe',   placeholder:'Min. 8 caractères'        },
                { key:'password_confirm', label:'Confirmer',              placeholder:'Confirmer le nouveau mot de passe' },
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
    </div>
  );
}
