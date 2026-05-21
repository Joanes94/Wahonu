import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORIES = ['Mode', 'Électronique', 'Alimentation', 'Beauté', 'Maison', 'Artisanat', 'Agriculture', 'Services', 'Informatique', 'Sport', 'Autre'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    full_name: '', gender: '', age: '', email: '',
    password: '', password_confirm: '', phone: '', role: 'client',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(p => ({ ...p, [name]: value }));
    if (errors[name]) setErrors(p => ({ ...p, [name]: '' }));
  };

  const validateStep1 = () => {
    const errs = {};
    if (!form.full_name.trim()) errs.full_name = 'Nom complet requis';
    if (!form.gender) errs.gender = 'Genre requis';
    if (!form.age) errs.age = 'Âge requis';
    else if (parseInt(form.age) < 16) errs.age = 'Vous devez avoir au moins 16 ans';
    if (!form.role) errs.role = 'Rôle requis';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const validateStep2 = () => {
    const errs = {};
    if (!form.email) errs.email = 'Email requis';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Email invalide';
    if (!form.password) errs.password = 'Mot de passe requis';
    else if (form.password.length < 8) errs.password = 'Minimum 8 caractères';
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(form.password)) errs.password = 'Doit contenir minuscule, majuscule et chiffre';
    if (form.password !== form.password_confirm) errs.password_confirm = 'Les mots de passe ne correspondent pas';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleNext = () => { if (validateStep1()) setStep(2); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep2()) return;
    setLoading(true);
    try {
      const user = await register(form);
      toast.success('Compte créé ! Bienvenue sur Wahonù 🎉');
      if (user.role === 'vendor') navigate('/vendor');
      else navigate('/');
    } catch (err) {
      const msg = err.response?.data?.message || 'Erreur lors de l\'inscription.';
      toast.error(msg);
      if (msg.toLowerCase().includes('email')) { setStep(2); setErrors({ email: msg }); }
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: '' };
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[a-z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    const levels = [
      { score: 0, label: '', color: '' },
      { score: 1, label: 'Très faible', color: '#EF4444' },
      { score: 2, label: 'Faible', color: '#F97316' },
      { score: 3, label: 'Moyen', color: '#EAB308' },
      { score: 4, label: 'Fort', color: '#22C55E' },
      { score: 5, label: 'Très fort', color: '#16A34A' },
    ];
    return levels[score];
  };
  const strength = passwordStrength(form.password);

  return (
    <div className="auth-page">
      {/* LEFT */}
      <div className="auth-left">
        <div style={{ position:'relative', zIndex:1, textAlign:'center', maxWidth:400 }}>
          <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:'0.75rem', marginBottom:'2rem' }}>
            <div style={{ width:52, height:52, borderRadius:14, background:'rgba(255,255,255,0.15)', backdropFilter:'blur(10px)', display:'flex', alignItems:'center', justifyContent:'center', border:'1px solid rgba(255,255,255,0.2)' }}>
              <ShoppingBag size={26} color="#fff" />
            </div>
            <span style={{ fontSize:'2rem', fontWeight:800, color:'#fff' }}>Wahonù</span>
          </div>
          <h2 style={{ color:'#fff', fontSize:'1.5rem', fontWeight:700, marginBottom:'1rem' }}>
            Rejoignez la communauté<br />
            <span style={{ color:'var(--clr-accent)' }}>africaine du commerce</span>
          </h2>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem', marginTop:'2rem' }}>
            {[
              { emoji:'🏪', title:'Vendeurs', desc:'Créez votre boutique en minutes' },
              { emoji:'🛒', title:'Clients', desc:'Achetez auprès de vendeurs locaux' },
              { emoji:'💬', title:'Chat live', desc:'Discutez avec vos vendeurs' },
              { emoji:'📦', title:'Suivi', desc:'Suivez vos commandes en temps réel' },
            ].map(f => (
              <div key={f.title} style={{ background:'rgba(255,255,255,0.07)', backdropFilter:'blur(8px)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:12, padding:'1rem', textAlign:'left' }}>
                <div style={{ fontSize:'1.5rem', marginBottom:'0.25rem' }}>{f.emoji}</div>
                <div style={{ color:'#fff', fontWeight:600, fontSize:'0.85rem' }}>{f.title}</div>
                <div style={{ color:'rgba(255,255,255,0.55)', fontSize:'0.75rem', lineHeight:1.4 }}>{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* RIGHT */}
      <div className="auth-right">
        <div style={{ width:'100%', maxWidth:400 }}>
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginBottom:'1.75rem' }}>
            <div style={{ width:36, height:36, borderRadius:10, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <ShoppingBag size={18} color="#fff" />
            </div>
            <span style={{ fontSize:'1.4rem', fontWeight:800 }}>Wahonù</span>
          </div>

          <h1 style={{ marginBottom:'0.25rem' }}>Créer un compte</h1>
          <p style={{ marginBottom:'1.5rem', color:'var(--clr-text-secondary)' }}>
            Déjà inscrit ? <Link to="/login" style={{ fontWeight:600 }}>Se connecter</Link>
          </p>

          {/* Stepper */}
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginBottom:'1.75rem' }}>
            {[1, 2].map((s) => (
              <div key={s} style={{ display:'flex', alignItems:'center', gap:'0.5rem', flex: s === 1 ? 'none' : 1 }}>
                <div style={{ width:28, height:28, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.75rem', fontWeight:700, transition:'all 0.2s', background: step >= s ? 'var(--clr-primary)' : 'var(--clr-border)', color: step >= s ? '#fff' : 'var(--clr-text-muted)' }}>
                  {step > s ? '✓' : s}
                </div>
                <span style={{ fontSize:'0.78rem', fontWeight: step === s ? 600 : 400, color: step === s ? 'var(--clr-text)' : 'var(--clr-text-muted)' }}>
                  {s === 1 ? 'Informations' : 'Sécurité'}
                </span>
                {s === 1 && <div style={{ flex:1, height:2, background: step > 1 ? 'var(--clr-primary)' : 'var(--clr-border)', borderRadius:1, margin:'0 0.5rem', transition:'background 0.3s' }} />}
              </div>
            ))}
          </div>

          {/* STEP 1 */}
          {step === 1 && (
            <div className="fade-in" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <div className="form-group">
                <label className="form-label">Nom complet *</label>
                <input name="full_name" value={form.full_name} onChange={handleChange} placeholder="Kofi Agyeman" className={`form-input ${errors.full_name ? 'error' : ''}`} />
                {errors.full_name && <span className="form-error">⚠ {errors.full_name}</span>}
              </div>

              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Genre *</label>
                  <select name="gender" value={form.gender} onChange={handleChange} className={`form-select ${errors.gender ? 'error' : ''}`}>
                    <option value="">Choisir</option>
                    <option value="homme">Homme</option>
                    <option value="femme">Femme</option>
                    <option value="autre">Autre</option>
                  </select>
                  {errors.gender && <span className="form-error">⚠ {errors.gender}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Âge * <span style={{ color:'var(--clr-text-muted)', fontWeight:400 }}>(min. 16)</span></label>
                  <input type="number" name="age" value={form.age} onChange={handleChange} placeholder="25" min="16" max="120" className={`form-input ${errors.age ? 'error' : ''}`} />
                  {errors.age && <span className="form-error">⚠ {errors.age}</span>}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Téléphone <span style={{ color:'var(--clr-text-muted)', fontWeight:400 }}>(optionnel)</span></label>
                <input name="phone" value={form.phone} onChange={handleChange} placeholder="+229 97 00 00 00" className="form-input" />
              </div>

              <div className="form-group">
                <label className="form-label">Je suis *</label>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem' }}>
                  {[
                    { value:'client', emoji:'🛒', title:'Client', desc:'J\'achète des produits' },
                    { value:'vendor', emoji:'🏪', title:'Vendeur', desc:'Je vends des produits' },
                  ].map(r => (
                    <button key={r.value} type="button" onClick={() => { setForm(p => ({ ...p, role:r.value })); setErrors(p => ({ ...p, role:'' })); }}
                      style={{ padding:'0.875rem', borderRadius:'var(--radius-md)', border:`2px solid ${form.role === r.value ? 'var(--clr-primary)' : 'var(--clr-border)'}`, background: form.role === r.value ? 'var(--clr-primary-light)' : 'var(--clr-surface)', textAlign:'left', cursor:'pointer', transition:'all 0.2s' }}>
                      <div style={{ fontSize:'1.25rem', marginBottom:'0.2rem' }}>{r.emoji}</div>
                      <div style={{ fontWeight:700, fontSize:'0.875rem', color:'var(--clr-text)' }}>{r.title}</div>
                      <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)' }}>{r.desc}</div>
                    </button>
                  ))}
                </div>
                {errors.role && <span className="form-error">⚠ {errors.role}</span>}
              </div>

              <button type="button" onClick={handleNext} className="btn btn-primary btn-full btn-lg" style={{ marginTop:'0.5rem' }}>
                Continuer <ArrowRight size={18} />
              </button>
            </div>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <form onSubmit={handleSubmit} className="fade-in" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
              <div className="form-group">
                <label className="form-label">Email *</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="votre@email.com" className={`form-input ${errors.email ? 'error' : ''}`} autoComplete="email" />
                {errors.email && <span className="form-error">⚠ {errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Mot de passe *</label>
                <div style={{ position:'relative' }}>
                  <input type={showPass ? 'text' : 'password'} name="password" value={form.password} onChange={handleChange} placeholder="Min. 8 caractères" className={`form-input ${errors.password ? 'error' : ''}`} style={{ paddingRight:'2.75rem' }} autoComplete="new-password" />
                  <button type="button" onClick={() => setShowPass(p => !p)} style={{ position:'absolute', right:'0.875rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)' }}>
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {form.password && (
                  <div style={{ marginTop:'0.375rem' }}>
                    <div style={{ display:'flex', gap:'3px', marginBottom:'0.25rem' }}>
                      {[1,2,3,4,5].map(i => (
                        <div key={i} style={{ flex:1, height:3, borderRadius:2, background: strength.score >= i ? strength.color : 'var(--clr-border)', transition:'background 0.3s' }} />
                      ))}
                    </div>
                    {strength.label && <span style={{ fontSize:'0.72rem', color:strength.color, fontWeight:600 }}>{strength.label}</span>}
                  </div>
                )}
                {errors.password && <span className="form-error">⚠ {errors.password}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Confirmer le mot de passe *</label>
                <div style={{ position:'relative' }}>
                  <input type={showConfirm ? 'text' : 'password'} name="password_confirm" value={form.password_confirm} onChange={handleChange} placeholder="Confirmer le mot de passe" className={`form-input ${errors.password_confirm ? 'error' : ''}`} style={{ paddingRight:'2.75rem' }} autoComplete="new-password" />
                  <button type="button" onClick={() => setShowConfirm(p => !p)} style={{ position:'absolute', right:'0.875rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)' }}>
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password_confirm && <span className="form-error">⚠ {errors.password_confirm}</span>}
              </div>

              <div style={{ display:'flex', gap:'0.75rem', marginTop:'0.5rem' }}>
                <button type="button" onClick={() => setStep(1)} className="btn btn-ghost" style={{ flex:'0 0 auto' }}>
                  <ArrowLeft size={16} /> Retour
                </button>
                <button type="submit" disabled={loading} className="btn btn-primary btn-full">
                  {loading ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'1rem', height:'1rem' }} /> Création…</> : <><span>Créer mon compte</span><ArrowRight size={16} /></>}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
