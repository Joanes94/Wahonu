import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { orderAPI } from '../../services/api';
import { ArrowLeft, CheckCircle, Smartphone, CreditCard, Banknote, Lock, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const PAYMENT_METHODS = [
  { id:'moov_money',    label:'Moov Money',     emoji:'🟡', color:'#F59E0B', desc:'Paiement via Moov Money',    type:'mobile' },
  { id:'mtn_momo',      label:'MTN MoMo',        emoji:'🟡', color:'#FACC15', desc:'Paiement via MTN Mobile Money', type:'mobile' },
  { id:'celtiis_cash',  label:'Celtiis Cash',   emoji:'🔵', color:'#3B82F6', desc:'Paiement via Celtiis Cash',  type:'mobile' },
  { id:'carte_bancaire',label:'Carte Bancaire', emoji:'💳', color:'#6366F1', desc:'Visa / Mastercard',           type:'card'   },
  { id:'especes',       label:'Espèces',         emoji:'💵', color:'#22C55E', desc:'Paiement à la livraison',    type:'cash'   },
];

// Composant formulaire Mobile Money
function MobileMoneyForm({ method, form, setForm, errors }) {
  const [showPin, setShowPin] = useState(false);
  const info = PAYMENT_METHODS.find(m => m.id === method);
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'0.875rem' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.875rem', background:`${info.color}18`, border:`1.5px solid ${info.color}44`, borderRadius:'var(--radius-lg)' }}>
        <span style={{ fontSize:'1.75rem' }}>{info.emoji}</span>
        <div>
          <div style={{ fontWeight:700, fontSize:'0.9rem' }}>{info.label}</div>
          <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>Entrez votre numéro et validez avec votre PIN</div>
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Numéro {info.label} *</label>
        <div style={{ position:'relative' }}>
          <Smartphone size={15} style={{ position:'absolute', left:'0.875rem', top:'50%', transform:'translateY(-50%)', color:'var(--clr-text-muted)', pointerEvents:'none' }}/>
          <input
            value={form.payment_phone}
            onChange={e => setForm(p => ({ ...p, payment_phone: e.target.value }))}
            placeholder="+229 97 00 00 00"
            className={`form-input ${errors.payment_phone ? 'error' : ''}`}
            style={{ paddingLeft:'2.75rem' }}
          />
        </div>
        {errors.payment_phone && <span className="form-error">⚠ {errors.payment_phone}</span>}
      </div>
      <div className="form-group">
        <label className="form-label">Code PIN *</label>
        <div style={{ position:'relative' }}>
          <Lock size={15} style={{ position:'absolute', left:'0.875rem', top:'50%', transform:'translateY(-50%)', color:'var(--clr-text-muted)', pointerEvents:'none' }}/>
          <input
            type={showPin ? 'text' : 'password'}
            value={form.payment_pin}
            onChange={e => setForm(p => ({ ...p, payment_pin: e.target.value }))}
            placeholder="••••"
            maxLength={6}
            className={`form-input ${errors.payment_pin ? 'error' : ''}`}
            style={{ paddingLeft:'2.75rem', letterSpacing:'0.3em', fontFamily:'var(--font-mono)' }}
          />
          <button type="button" onClick={() => setShowPin(p => !p)} style={{ position:'absolute', right:'0.875rem', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-muted)', fontSize:'0.75rem' }}>
            {showPin ? 'Masquer' : 'Voir'}
          </button>
        </div>
        {errors.payment_pin && <span className="form-error">⚠ {errors.payment_pin}</span>}
        <span className="form-hint">Votre code PIN confidentiel {info.label}</span>
      </div>
    </div>
  );
}

// Formulaire Carte Bancaire
function CardForm({ form, setForm, errors }) {
  const formatCardNumber = (val) => val.replace(/\D/g,'').replace(/(.{4})/g,'$1 ').trim().slice(0,19);
  const formatExpiry = (val) => {
    const clean = val.replace(/\D/g,'');
    if (clean.length >= 3) return clean.slice(0,2) + '/' + clean.slice(2,4);
    return clean;
  };
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'0.875rem' }}>
      <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.875rem', background:'#EEF2FF', border:'1.5px solid #C7D2FE', borderRadius:'var(--radius-lg)' }}>
        <CreditCard size={22} color="#6366F1"/>
        <div>
          <div style={{ fontWeight:700, fontSize:'0.9rem' }}>Carte Bancaire</div>
          <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>Visa · Mastercard · Simulation sécurisée</div>
        </div>
        <div style={{ marginLeft:'auto', display:'flex', gap:'0.375rem' }}>
          {['💳','🔒'].map(e => <span key={e} style={{ fontSize:'1.1rem' }}>{e}</span>)}
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Titulaire de la carte *</label>
        <input value={form.card_holder} onChange={e => setForm(p => ({ ...p, card_holder: e.target.value.toUpperCase() }))} placeholder="NOM PRÉNOM" className={`form-input ${errors.card_holder ? 'error' : ''}`} style={{ fontFamily:'var(--font-mono)', letterSpacing:'0.05em' }}/>
        {errors.card_holder && <span className="form-error">⚠ {errors.card_holder}</span>}
      </div>
      <div className="form-group">
        <label className="form-label">Numéro de carte *</label>
        <input value={form.card_number} onChange={e => setForm(p => ({ ...p, card_number: formatCardNumber(e.target.value) }))} placeholder="0000 0000 0000 0000" maxLength={19} className={`form-input ${errors.card_number ? 'error' : ''}`} style={{ fontFamily:'var(--font-mono)', letterSpacing:'0.1em' }}/>
        {errors.card_number && <span className="form-error">⚠ {errors.card_number}</span>}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem' }}>
        <div className="form-group">
          <label className="form-label">Date d'expiration *</label>
          <input value={form.card_expiry} onChange={e => setForm(p => ({ ...p, card_expiry: formatExpiry(e.target.value) }))} placeholder="MM/AA" maxLength={5} className={`form-input ${errors.card_expiry ? 'error' : ''}`} style={{ fontFamily:'var(--font-mono)' }}/>
          {errors.card_expiry && <span className="form-error">⚠ {errors.card_expiry}</span>}
        </div>
        <div className="form-group">
          <label className="form-label">CVV *</label>
          <input type="password" value={form.card_cvv} onChange={e => setForm(p => ({ ...p, card_cvv: e.target.value.replace(/\D/g,'').slice(0,3) }))} placeholder="•••" maxLength={3} className={`form-input ${errors.card_cvv ? 'error' : ''}`} style={{ fontFamily:'var(--font-mono)', letterSpacing:'0.2em' }}/>
          {errors.card_cvv && <span className="form-error">⚠ {errors.card_cvv}</span>}
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  const { items, total, shopId, clearCart } = useCart();
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1=livraison, 2=paiement, 3=confirmation
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    delivery_address: '',
    delivery_city:    '',
    delivery_phone:   '',
    notes:            '',
    payment_method:   '',
    payment_phone:    '',
    payment_pin:      '',
    card_number:      '',
    card_expiry:      '',
    card_cvv:         '',
    card_holder:      '',
  });

  if (!items.length && !order) {
    navigate('/cart');
    return null;
  }

  const validateStep1 = () => {
    const errs = {};
    if (!form.delivery_address.trim()) errs.delivery_address = 'Adresse requise';
    if (!form.delivery_city.trim())    errs.delivery_city    = 'Ville requise';
    if (!form.delivery_phone.trim())   errs.delivery_phone   = 'Téléphone requis';
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const validateStep2 = () => {
    const errs = {};
    const mobileMethods = ['moov_money','mtn_momo','celtiis_cash'];
    if (!form.payment_method) { errs.payment_method = 'Choisissez un mode de paiement'; }
    else if (mobileMethods.includes(form.payment_method)) {
      if (!form.payment_phone) errs.payment_phone = 'Numéro requis';
      if (!form.payment_pin)   errs.payment_pin   = 'PIN requis';
      else if (form.payment_pin.length < 4) errs.payment_pin = 'PIN trop court (min 4 chiffres)';
    } else if (form.payment_method === 'carte_bancaire') {
      if (!form.card_holder)  errs.card_holder  = 'Requis';
      if (!form.card_number || form.card_number.replace(/\s/g,'').length < 16) errs.card_number = 'Numéro invalide';
      if (!form.card_expiry || form.card_expiry.length < 5) errs.card_expiry = 'Date invalide';
      if (!form.card_cvv || form.card_cvv.length < 3) errs.card_cvv = 'CVV invalide';
    }
    setErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleSubmit = async () => {
    if (!validateStep2()) return;
    setLoading(true);
    try {
      const payload = {
        items:            items.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
        shop_id:          shopId,
        payment_method:   form.payment_method,
        delivery_address: form.delivery_address,
        delivery_city:    form.delivery_city,
        delivery_phone:   form.delivery_phone,
        notes:            form.notes || undefined,
      };

      const mobileMethods = ['moov_money','mtn_momo','celtiis_cash'];
      if (mobileMethods.includes(form.payment_method)) {
        payload.payment_phone = form.payment_phone;
        payload.payment_pin   = form.payment_pin;
      } else if (form.payment_method === 'carte_bancaire') {
        payload.card_number = form.card_number.replace(/\s/g,'');
        payload.card_expiry = form.card_expiry;
        payload.card_cvv    = form.card_cvv;
        payload.card_holder = form.card_holder;
      }

      const res = await orderAPI.createOrder(payload);
      setOrder(res.data.data);
      clearCart();
      setStep(3);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de la commande.');
    } finally {
      setLoading(false);
    }
  };

  const selectedMethod = PAYMENT_METHODS.find(m => m.id === form.payment_method);

  // ── ÉTAPE 3 : CONFIRMATION ─────────────────────────────────────────────
  if (step === 3 && order) return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'2rem', textAlign:'center' }}>
      <div style={{ maxWidth:480, width:'100%' }}>
        <div style={{ width:80, height:80, borderRadius:'50%', background:'#DCFCE7', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.5rem' }}>
          <CheckCircle size={40} color="#16A34A"/>
        </div>
        <h2 style={{ fontWeight:800, marginBottom:'0.5rem' }}>Commande confirmée ! 🎉</h2>
        <p style={{ color:'var(--clr-text-secondary)', marginBottom:'1.5rem' }}>
          Votre paiement a été traité avec succès.
        </p>

        <div style={{ background:'var(--clr-surface)', borderRadius:'var(--radius-xl)', border:'1px solid var(--clr-border)', padding:'1.25rem', marginBottom:'1.5rem', textAlign:'left' }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0.75rem', fontSize:'0.85rem' }}>
            {[
              { label:'Référence',  value: order.reference,      mono:true  },
              { label:'Transaction',value: order.transaction_ref, mono:true  },
              { label:'Montant',    value: `${Number(order.total).toLocaleString()} FCFA`, mono:true },
              { label:'Paiement',   value: PAYMENT_METHODS.find(m=>m.id===order.payment_method)?.label || order.payment_method },
              { label:'Statut',     value: '✅ Payé'            },
              { label:'Boutique',   value: order.shop_name       },
            ].map(({ label, value, mono }) => (
              <div key={label} style={{ padding:'0.625rem', background:'var(--clr-surface-2)', borderRadius:'var(--radius-sm)' }}>
                <div style={{ fontSize:'0.7rem', color:'var(--clr-text-muted)', marginBottom:'0.2rem' }}>{label}</div>
                <div style={{ fontWeight:700, fontSize:'0.85rem', fontFamily: mono ? 'var(--font-mono)' : 'inherit' }}>{value}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display:'flex', flexDirection:'column', gap:'0.75rem' }}>
          <button onClick={() => navigate('/orders')} className="btn btn-primary btn-full">
            Voir mes commandes
          </button>
          <Link to="/" className="btn btn-ghost btn-full">Continuer mes achats</Link>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:'var(--clr-bg)' }}>
      {/* Header */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', height:60, display:'flex', alignItems:'center' }}>
        <div className="container" style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <button onClick={() => step > 1 ? setStep(s=>s-1) : navigate('/cart')} style={{ background:'none', border:'none', cursor:'pointer', display:'flex', alignItems:'center', gap:'0.375rem', color:'var(--clr-text-secondary)', fontSize:'0.875rem', fontWeight:500 }}>
            <ArrowLeft size={15}/> {step === 1 ? 'Panier' : 'Retour'}
          </button>
          <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
            {[1,2].map(s => (
              <div key={s} style={{ display:'flex', alignItems:'center', gap:'0.375rem' }}>
                <div style={{ width:24, height:24, borderRadius:'50%', background: step >= s ? 'var(--clr-primary)' : 'var(--clr-border)', color: step >= s ? '#fff' : 'var(--clr-text-muted)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.72rem', fontWeight:700 }}>{s}</div>
                <span style={{ fontSize:'0.75rem', color: step === s ? 'var(--clr-text)' : 'var(--clr-text-muted)', fontWeight: step === s ? 600 : 400 }}>
                  {s === 1 ? 'Livraison' : 'Paiement'}
                </span>
                {s < 2 && <div style={{ width:24, height:2, background: step > s ? 'var(--clr-primary)' : 'var(--clr-border)', margin:'0 0.25rem' }}/>}
              </div>
            ))}
          </div>
          <div style={{ fontSize:'0.85rem', fontWeight:700, color:'var(--clr-primary)', fontFamily:'var(--font-mono)' }}>
            {total.toLocaleString()} FCFA
          </div>
        </div>
      </div>

      <div className="container" style={{ padding:'1.5rem 1rem', maxWidth:640 }}>

        {/* ÉTAPE 1 : LIVRAISON */}
        {step === 1 && (
          <div className="fade-in">
            <h2 style={{ fontWeight:800, marginBottom:'1.25rem' }}>📍 Infos de livraison</h2>
            <div className="card">
              <div className="card-body" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
                <div className="form-group">
                  <label className="form-label">Adresse de livraison *</label>
                  <input value={form.delivery_address} onChange={e => setForm(p=>({...p,delivery_address:e.target.value}))} placeholder="Quartier, rue, numéro…" className={`form-input ${errors.delivery_address?'error':''}`}/>
                  {errors.delivery_address && <span className="form-error">⚠ {errors.delivery_address}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Ville *</label>
                  <input value={form.delivery_city} onChange={e => setForm(p=>({...p,delivery_city:e.target.value}))} placeholder="Cotonou" className={`form-input ${errors.delivery_city?'error':''}`}/>
                  {errors.delivery_city && <span className="form-error">⚠ {errors.delivery_city}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Téléphone de livraison *</label>
                  <input value={form.delivery_phone} onChange={e => setForm(p=>({...p,delivery_phone:e.target.value}))} placeholder="+229 97 00 00 00" className={`form-input ${errors.delivery_phone?'error':''}`}/>
                  {errors.delivery_phone && <span className="form-error">⚠ {errors.delivery_phone}</span>}
                </div>
                <div className="form-group">
                  <label className="form-label">Notes <span style={{color:'var(--clr-text-muted)',fontWeight:400}}>(optionnel)</span></label>
                  <textarea value={form.notes} onChange={e => setForm(p=>({...p,notes:e.target.value}))} placeholder="Instructions spéciales pour la livraison…" className="form-textarea" rows={2}/>
                </div>
              </div>
            </div>

            {/* Résumé mini */}
            <div style={{ margin:'1.25rem 0', padding:'1rem', background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--clr-border)' }}>
              <div style={{ fontWeight:600, fontSize:'0.85rem', marginBottom:'0.75rem', color:'var(--clr-text-secondary)' }}>{items.length} article{items.length>1?'s':''}</div>
              {items.map(i => (
                <div key={i.product_id} style={{ display:'flex', justifyContent:'space-between', fontSize:'0.85rem', marginBottom:'0.375rem' }}>
                  <span style={{ color:'var(--clr-text-secondary)' }}>{i.name} × {i.quantity}</span>
                  <span style={{ fontWeight:700, fontFamily:'var(--font-mono)' }}>{(i.price*i.quantity).toLocaleString()} FCFA</span>
                </div>
              ))}
              <div style={{ borderTop:'1px solid var(--clr-border)', paddingTop:'0.625rem', marginTop:'0.625rem', display:'flex', justifyContent:'space-between', fontWeight:800 }}>
                <span>Total</span>
                <span style={{ color:'var(--clr-primary)', fontFamily:'var(--font-mono)' }}>{total.toLocaleString()} FCFA</span>
              </div>
            </div>

            <button onClick={() => { if(validateStep1()) setStep(2); }} className="btn btn-primary btn-full btn-lg">
              Continuer vers le paiement
            </button>
          </div>
        )}

        {/* ÉTAPE 2 : PAIEMENT */}
        {step === 2 && (
          <div className="fade-in">
            <h2 style={{ fontWeight:800, marginBottom:'1.25rem' }}>💳 Mode de paiement</h2>

            {/* Sélection méthode */}
            <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem', marginBottom:'1.25rem' }}>
              {PAYMENT_METHODS.map(m => (
                <button key={m.id} type="button" onClick={() => { setForm(p=>({...p,payment_method:m.id,payment_phone:'',payment_pin:'',card_number:'',card_expiry:'',card_cvv:'',card_holder:''})); setErrors({}); }}
                  style={{ display:'flex', alignItems:'center', gap:'0.875rem', padding:'0.875rem 1rem', borderRadius:'var(--radius-lg)', border:`2px solid ${form.payment_method===m.id ? m.color : 'var(--clr-border)'}`, background: form.payment_method===m.id ? `${m.color}12` : 'var(--clr-surface)', cursor:'pointer', transition:'all 0.2s', textAlign:'left' }}>
                  <span style={{ fontSize:'1.5rem', flexShrink:0 }}>{m.emoji}</span>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--clr-text)' }}>{m.label}</div>
                    <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>{m.desc}</div>
                  </div>
                  <div style={{ width:18, height:18, borderRadius:'50%', border:`2px solid ${form.payment_method===m.id ? m.color : 'var(--clr-border)'}`, background: form.payment_method===m.id ? m.color : 'transparent', flexShrink:0 }}>
                    {form.payment_method===m.id && <div style={{ width:'100%', height:'100%', borderRadius:'50%', background:'#fff', transform:'scale(0.45)' }}/>}
                  </div>
                </button>
              ))}
            </div>
            {errors.payment_method && <div className="alert alert-error" style={{ marginBottom:'1rem' }}><AlertCircle size={15}/> {errors.payment_method}</div>}

            {/* Formulaire selon méthode */}
            {selectedMethod?.type === 'mobile' && (
              <div className="card" style={{ marginBottom:'1.25rem' }}>
                <div className="card-body">
                  <MobileMoneyForm method={form.payment_method} form={form} setForm={setForm} errors={errors}/>
                </div>
              </div>
            )}
            {selectedMethod?.type === 'card' && (
              <div className="card" style={{ marginBottom:'1.25rem' }}>
                <div className="card-body">
                  <CardForm form={form} setForm={setForm} errors={errors}/>
                </div>
              </div>
            )}
            {selectedMethod?.type === 'cash' && (
              <div style={{ padding:'1rem', background:'#F0FDF4', border:'1.5px solid #BBF7D0', borderRadius:'var(--radius-lg)', marginBottom:'1.25rem', display:'flex', gap:'0.75rem', alignItems:'flex-start' }}>
                <Banknote size={22} color="#16A34A" style={{ flexShrink:0, marginTop:2 }}/>
                <div>
                  <div style={{ fontWeight:700, color:'#166534', marginBottom:'0.25rem' }}>Paiement à la livraison</div>
                  <div style={{ fontSize:'0.85rem', color:'#166534', lineHeight:1.6 }}>
                    Préparez <strong>{total.toLocaleString()} FCFA</strong> en espèces lors de la réception de votre commande.
                  </div>
                </div>
              </div>
            )}

            {/* Résumé total */}
            <div style={{ display:'flex', justifyContent:'space-between', padding:'1rem', background:'var(--clr-surface)', borderRadius:'var(--radius-lg)', border:'1px solid var(--clr-border)', marginBottom:'1.25rem', fontWeight:800 }}>
              <span>Total à payer</span>
              <span style={{ color:'var(--clr-primary)', fontFamily:'var(--font-mono)', fontSize:'1.1rem' }}>{total.toLocaleString()} FCFA</span>
            </div>

            <button onClick={handleSubmit} disabled={loading || !form.payment_method} className="btn btn-primary btn-full btn-lg" style={{ opacity: loading||!form.payment_method ? 0.7 : 1 }}>
              {loading ? (
                <><span className="spinner" style={{ borderTopColor:'#fff', width:'1rem', height:'1rem' }}/> Traitement en cours…</>
              ) : (
                <><Lock size={16}/> Confirmer et payer {total.toLocaleString()} FCFA</>
              )}
            </button>
            <p style={{ textAlign:'center', fontSize:'0.72rem', color:'var(--clr-text-muted)', marginTop:'0.75rem' }}>
              🔒 Paiement sécurisé — Simulation à des fins de démonstration
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
