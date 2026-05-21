import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authAPI } from '../../services/api';
import { ShoppingBag, Mail, ArrowLeft, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return setError('Email requis');
    if (!/\S+@\S+\.\S+/.test(email)) return setError('Email invalide');
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
    } catch {
      toast.error('Erreur serveur. Réessayez.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div style={{ position:'relative', zIndex:1, textAlign:'center' }}>
          <div style={{ fontSize:'4rem', marginBottom:'1.5rem' }}>🔐</div>
          <h2 style={{ color:'#fff', fontSize:'1.75rem', fontWeight:700, marginBottom:'1rem' }}>Mot de passe oublié ?</h2>
          <p style={{ color:'rgba(255,255,255,0.65)', lineHeight:1.7, maxWidth:320 }}>
            Pas de souci. Renseignez votre email et nous vous enverrons un lien pour réinitialiser votre mot de passe.
          </p>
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

          {!sent ? (
            <>
              <h1 style={{ marginBottom:'0.5rem' }}>Réinitialiser</h1>
              <p style={{ marginBottom:'2rem', color:'var(--clr-text-secondary)' }}>Entrez votre email pour recevoir les instructions.</p>
              <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
                <div className="form-group">
                  <label className="form-label">Adresse email</label>
                  <div style={{ position:'relative' }}>
                    <Mail size={16} style={{ position:'absolute', left:'0.875rem', top:'50%', transform:'translateY(-50%)', color:'var(--clr-text-muted)', pointerEvents:'none' }} />
                    <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }} placeholder="votre@email.com" className={`form-input ${error ? 'error' : ''}`} style={{ paddingLeft:'2.75rem' }} autoFocus />
                  </div>
                  {error && <span className="form-error">⚠ {error}</span>}
                </div>
                <button type="submit" disabled={loading} className="btn btn-primary btn-full btn-lg">
                  {loading ? <><span className="spinner" style={{ borderTopColor:'#fff', width:'1rem', height:'1rem' }} /> Envoi…</> : 'Envoyer le lien'}
                </button>
              </form>
            </>
          ) : (
            <div className="fade-in" style={{ textAlign:'center', padding:'1rem 0' }}>
              <div style={{ width:72, height:72, borderRadius:'50%', background:'#DCFCE7', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.5rem' }}>
                <CheckCircle size={36} color="#16A34A" />
              </div>
              <h2 style={{ marginBottom:'0.75rem' }}>Email envoyé !</h2>
              <p style={{ color:'var(--clr-text-secondary)', marginBottom:'0.75rem', lineHeight:1.6 }}>
                Si <strong>{email}</strong> est associé à un compte Wahonù, vous recevrez un email dans quelques minutes.
              </p>
              <p style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)', marginBottom:'2rem' }}>Vérifiez aussi vos spams.</p>
              <button onClick={() => { setSent(false); setEmail(''); }} style={{ background:'none', border:'none', color:'var(--clr-primary)', fontWeight:600, cursor:'pointer', fontSize:'0.875rem' }}>
                Renvoyer l'email
              </button>
            </div>
          )}

          <div style={{ marginTop:'2rem', textAlign:'center' }}>
            <Link to="/login" style={{ display:'inline-flex', alignItems:'center', gap:'0.375rem', fontSize:'0.875rem', fontWeight:500, color:'var(--clr-text-secondary)' }}>
              <ArrowLeft size={14} /> Retour à la connexion
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
