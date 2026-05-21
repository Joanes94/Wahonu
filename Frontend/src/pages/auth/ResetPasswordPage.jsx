import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { ShoppingBag, Eye, EyeOff, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', password_confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const errs = {};
    if (!form.password) errs.password = 'Requis';
    else if (form.password.length < 8) errs.password = 'Minimum 8 caractères';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)) errs.password = 'Doit contenir minuscule, majuscule et chiffre';
    if (form.password !== form.password_confirm) errs.password_confirm = 'Mots de passe différents';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await authAPI.resetPassword(token, { password: form.password, password_confirm: form.password_confirm });
      setDone(true);
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Lien invalide ou expiré.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div style={{ position:'relative', zIndex:1, textAlign:'center' }}>
          <div style={{ fontSize:'4rem', marginBottom:'1.5rem' }}>🔑</div>
          <h2 style={{ color:'#fff', fontSize:'1.75rem', fontWeight:700, marginBottom:'1rem' }}>Nouveau mot de passe</h2>
          <p style={{ color:'rgba(255,255,255,0.65)', lineHeight:1.7, maxWidth:320 }}>Choisissez un mot de passe fort : au moins 8 caractères avec des majuscules, minuscules et chiffres.</p>
        </div>
      </div>
      <div className="auth-right">
        <div style={{ width:'100%', maxWidth:380 }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginBottom:'2rem' }}>
            <div style={{ width:36, height:36, borderRadius:10, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ShoppingBag size={18} color="#fff" />
            </div>
            <span style={{ fontSize:'1.4rem', fontWeight:800 }}>Wahonù</span>
          </div>

          {!done ? (
            <>
              <h1 style={{ marginBottom:'0.5rem' }}>Nouveau mot de passe</h1>
              <p style={{ marginBottom:'2rem', color:'var(--clr-text-secondary)' }}>Ce lien est valide 1 heure.</p>
              <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
                <div className="form-group">
                  <label className="form-label">Nouveau mot de passe</label>
                  <div style={{ position:'relative' }}>
                    <input type={showPass ? 'text' : 'password'} value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} placeholder="Min. 8 caractères" className={`form-input ${errors.password ? 'error' : ''}`} style={{ paddingRight:'2.75rem' }} />
                    <button type="button" onClick={() => setShowPass(p => !p)} style={{ position:'absolute', right:'0.875rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)' }}>
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <span className="form-error">⚠ {errors.password}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Confirmer</label>
                  <input type="password" value={form.password_confirm} onChange={e => setForm(p => ({ ...p, password_confirm: e.target.value }))} placeholder="Confirmer" className={`form-input ${errors.password_confirm ? 'error' : ''}`} />
                  {errors.password_confirm && <span className="form-error">⚠ {errors.password_confirm}</span>}
                </div>
                <button type="submit" disabled={loading} className="btn btn-primary btn-full btn-lg">
                  {loading ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'1rem', height:'1rem' }} /> Modification…</> : 'Modifier le mot de passe'}
                </button>
              </form>
            </>
          ) : (
            <div className="fade-in" style={{ textAlign:'center', padding:'1rem 0' }}>
              <div style={{ width:72, height:72, borderRadius:'50%', background:'#DCFCE7', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.5rem' }}>
                <CheckCircle size={36} color="#16A34A" />
              </div>
              <h2 style={{ marginBottom:'0.75rem' }}>Mot de passe modifié !</h2>
              <p style={{ color:'var(--clr-text-secondary)', marginBottom:'1.5rem' }}>Redirection vers la connexion dans 3s…</p>
              <Link to="/login" className="btn btn-primary">Se connecter maintenant</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
