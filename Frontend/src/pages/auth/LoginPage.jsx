import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, ShoppingBag, Mail, Lock, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors(p => ({ ...p, [e.target.name]: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.email) errs.email = 'Email requis';
    if (!form.password) errs.password = 'Mot de passe requis';
    if (Object.keys(errs).length) return setErrors(errs);

    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Bienvenue, ${user.full_name.split(' ')[0]} !`);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'vendor') navigate('/vendor');
      else navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur de connexion.';
      toast.error(msg);
      if (msg.toLowerCase().includes('mot de passe')) setErrors({ password: msg });
      else if (msg.toLowerCase().includes('email')) setErrors({ email: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* LEFT PANEL */}
      <div className="auth-left">
        <div style={{ position:'relative', zIndex:1, textAlign:'center', maxWidth:400 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'0.75rem', marginBottom:'2.5rem' }}>
            <div style={{ width:52, height:52, borderRadius:14, background:'rgba(255,255,255,0.15)', backdropFilter:'blur(10px)', display:'flex', alignItems:'center', justifyContent:'center', border:'1px solid rgba(255,255,255,0.2)' }}>
              <ShoppingBag size={26} color="#fff" />
            </div>
            <span style={{ fontSize:'2rem', fontWeight:800, color:'#fff', letterSpacing:'-0.03em' }}>Wahonù</span>
          </div>
          <h2 style={{ color:'#fff', fontSize:'1.75rem', fontWeight:700, marginBottom:'1rem', lineHeight:1.3 }}>
            L'Afrique commerce<br />
            <span style={{ color:'var(--clr-accent)' }}>ensemble.</span>
          </h2>
          <p style={{ color:'rgba(255,255,255,0.65)', lineHeight:1.7, marginBottom:'2.5rem' }}>
            Des milliers de boutiques africaines en ligne. Vendez, achetez, et connectez-vous en temps réel.
          </p>
          <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
            {['🛍️ Boutiques locales vérifiées', '⚡ Chat vendeur-client en temps réel', '🔒 Paiement sécurisé'].map(f => (
              <div key={f} style={{ background:'rgba(255,255,255,0.08)', backdropFilter:'blur(8px)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:12, padding:'0.75rem 1rem', color:'rgba(255,255,255,0.85)', fontSize:'0.875rem', fontWeight:500 }}>
                {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="auth-right">
        <div style={{ width:'100%', maxWidth:380 }}>
          {/* Mobile logo */}
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginBottom:'2rem' }}>
            <div style={{ width:36, height:36, borderRadius:10, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ShoppingBag size={18} color="#fff" />
            </div>
            <span style={{ fontSize:'1.4rem', fontWeight:800, color:'var(--clr-text)' }}>Wahonù</span>
          </div>

          <h1 style={{ marginBottom:'0.5rem' }}>Connexion</h1>
          <p style={{ marginBottom:'2rem', color:'var(--clr-text-secondary)' }}>
            Pas encore de compte ?{' '}
            <Link to="/register" style={{ fontWeight:600 }}>Créer un compte</Link>
          </p>

          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            {/* Email */}
            <div className="form-group">
              <label className="form-label">Email</label>
              <div style={{ position:'relative' }}>
                <Mail size={16} style={{ position:'absolute', left:'0.875rem', top:'50%', transform:'translateY(-50%)', color:'var(--clr-text-muted)', pointerEvents:'none' }} />
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="votre@email.com"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  style={{ paddingLeft:'2.75rem' }}
                  autoComplete="email"
                />
              </div>
              {errors.email && <span className="form-error">⚠ {errors.email}</span>}
            </div>

            {/* Password */}
            <div className="form-group">
              <label className="form-label">Mot de passe</label>
              <div style={{ position:'relative' }}>
                <Lock size={16} style={{ position:'absolute', left:'0.875rem', top:'50%', transform:'translateY(-50%)', color:'var(--clr-text-muted)', pointerEvents:'none' }} />
                <input
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Votre mot de passe"
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  style={{ paddingLeft:'2.75rem', paddingRight:'2.75rem' }}
                  autoComplete="current-password"
                />
                <button type="button" onClick={() => setShowPass(p => !p)} style={{ position:'absolute', right:'0.875rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--clr-text-muted)', cursor:'pointer' }}>
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <span className="form-error">⚠ {errors.password}</span>}
            </div>

            <div style={{ textAlign:'right', marginTop:'-0.5rem' }}>
              <Link to="/forgot-password" style={{ fontSize:'0.85rem', fontWeight:500 }}>Mot de passe oublié ?</Link>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary btn-full btn-lg" style={{ marginTop:'0.5rem' }}>
              {loading ? <><span className="spinner" style={{ borderTopColor:'#fff' }} /> Connexion…</> : <><span>Se connecter</span><ArrowRight size={18} /></>}
            </button>
          </form>

          <p style={{ textAlign:'center', marginTop:'2rem', fontSize:'0.78rem', color:'var(--clr-text-muted)' }}>
            En vous connectant, vous acceptez nos <a href="#">CGU</a> et notre <a href="#">politique de confidentialité</a>.
          </p>
        </div>
      </div>
    </div>
  );
}
