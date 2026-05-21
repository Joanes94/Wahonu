import { useState, useEffect, useCallback } from 'react';
import { adminAPI } from '../../services/api';
import { Search, UserX, UserCheck, Trash2, Shield, User, Store, X, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLE_BADGE = { client:'badge-info', vendor:'badge-warning', admin:'badge-error' };
const ROLE_LABEL = { client:'Client', vendor:'Vendeur', admin:'Admin' };

function SuspendModal({ user, onClose, onDone }) {
  const [days, setDays] = useState('7');
  const [reason, setReason] = useState('');
  const [indefinite, setIndefinite] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await adminAPI.suspendUser(user.id, { duration_days: indefinite ? null : parseInt(days), reason });
      toast.success(`${user.full_name} suspendu.`);
      onDone(user.id, 'suspend', { indefinite, days: parseInt(days) });
      onClose();
    } catch (err) { toast.error(err.response?.data?.message || 'Erreur.'); }
    finally { setLoading(false); }
  };

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:420 }}>
        <div className="modal-header">
          <h3>Suspendre le compte</h3>
          <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer' }}><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.75rem', background:'#FFFBEB', borderRadius:'var(--radius-md)', border:'1px solid #FDE68A' }}>
              <div className="avatar avatar-sm" style={{ background:'#FEF3C7', color:'#92400E' }}>{user.full_name[0]}</div>
              <div>
                <div style={{ fontWeight:700, fontSize:'0.875rem' }}>{user.full_name}</div>
                <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)' }}>{user.email}</div>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Durée</label>
              <div style={{ display:'flex', gap:'0.5rem', flexWrap:'wrap' }}>
                {['3','7','14','30'].map(d => (
                  <button key={d} type="button" onClick={() => { setDays(d); setIndefinite(false); }}
                    style={{ padding:'0.4rem 0.75rem', borderRadius:'var(--radius-sm)', border:`1.5px solid ${!indefinite && days===d ? 'var(--clr-primary)' : 'var(--clr-border)'}`, background: !indefinite && days===d ? 'var(--clr-primary-light)' : 'transparent', fontWeight:600, fontSize:'0.8rem', cursor:'pointer', color: !indefinite && days===d ? 'var(--clr-primary)' : 'var(--clr-text-secondary)' }}>
                    {d}j
                  </button>
                ))}
                <button type="button" onClick={() => setIndefinite(true)}
                  style={{ padding:'0.4rem 0.75rem', borderRadius:'var(--radius-sm)', border:`1.5px solid ${indefinite ? '#EF4444' : 'var(--clr-border)'}`, background: indefinite ? '#FEE2E2' : 'transparent', fontWeight:600, fontSize:'0.8rem', cursor:'pointer', color: indefinite ? '#DC2626' : 'var(--clr-text-secondary)' }}>
                  Indéfini
                </button>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Raison <span style={{ color:'var(--clr-text-muted)', fontWeight:400 }}>(optionnel)</span></label>
              <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Motif de la suspension…" className="form-textarea" rows={2} />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn btn-ghost">Annuler</button>
            <button type="submit" disabled={loading} style={{ background:'#F97316', color:'#fff', border:'none', padding:'0.5rem 1.25rem', borderRadius:'var(--radius-md)', fontWeight:600, cursor:'pointer' }}>
              {loading ? 'Suspension…' : 'Suspendre'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [suspendModal, setSuspendModal] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getUsers({ page, limit:15, role:roleFilter, status:statusFilter, search });
      setUsers(res.data.data);
      setStats(res.data.stats);
      setPagination(res.data.pagination);
    } catch { toast.error('Erreur chargement.'); }
    finally { setLoading(false); }
  }, [page, roleFilter, statusFilter, search]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleToggleActive = async (user) => {
    try {
      await adminAPI.toggleActive(user.id);
      setUsers(u => u.map(x => x.id === user.id ? { ...x, is_active: !x.is_active } : x));
      toast.success(`Compte ${user.is_active ? 'désactivé' : 'activé'}.`);
    } catch (err) { toast.error(err.response?.data?.message || 'Erreur.'); }
  };

  const handleUnsuspend = async (user) => {
    try {
      await adminAPI.unsuspendUser(user.id);
      setUsers(u => u.map(x => x.id === user.id ? { ...x, is_suspended: false, suspended_until: null } : x));
      toast.success('Suspension levée.');
    } catch { toast.error('Erreur.'); }
  };

  const handleDelete = async (user) => {
    if (!confirm(`Supprimer définitivement ${user.full_name} ?`)) return;
    try {
      await adminAPI.deleteUser(user.id);
      setUsers(u => u.filter(x => x.id !== user.id));
      toast.success('Utilisateur supprimé.');
      if (selectedUser?.id === user.id) setSelectedUser(null);
    } catch (err) { toast.error(err.response?.data?.message || 'Erreur.'); }
  };

  const handleSuspendDone = (userId) => {
    setUsers(u => u.map(x => x.id === userId ? { ...x, is_suspended: true } : x));
  };

  const getStatus = (u) => {
    if (!u.is_active) return { label:'Inactif', class:'badge-neutral' };
    if (u.is_suspended) return { label:'Suspendu', class:'badge-error' };
    return { label:'Actif', class:'badge-success' };
  };

  return (
    <div className="fade-in">
      <div style={{ marginBottom:'1.25rem' }}>
        <h1 style={{ fontSize:'1.4rem', fontWeight:800, marginBottom:'0.2rem' }}>Utilisateurs</h1>
        {stats && (
          <div style={{ display:'flex', gap:'0.75rem', flexWrap:'wrap', marginTop:'0.75rem' }}>
            {[
              { label:'Total', value:stats.total||0, color:'var(--clr-text)' },
              { label:'Clients', value:stats.clients||0, color:'#0EA5E9' },
              { label:'Vendeurs', value:stats.vendors||0, color:'#F59E0B' },
              { label:'Inactifs', value:stats.inactive||0, color:'#6B7280' },
              { label:'Suspendus', value:stats.suspended||0, color:'#EF4444' },
            ].map(s => (
              <div key={s.label} style={{ background:'var(--clr-surface)', border:'1px solid var(--clr-border)', borderRadius:'var(--radius-md)', padding:'0.375rem 0.75rem', fontSize:'0.78rem' }}>
                <span style={{ color:'var(--clr-text-muted)' }}>{s.label} </span>
                <strong style={{ color:s.color }}>{s.value}</strong>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:'0.625rem', marginBottom:'1rem', flexWrap:'wrap' }}>
        <div className="search-bar" style={{ flex:'1 1 180px' }}>
          <Search size={15} className="search-icon" />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Rechercher…" className="form-input" style={{ paddingLeft:'2.5rem' }} />
        </div>
        <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); setPage(1); }} className="form-select" style={{ width:'auto', minWidth:130 }}>
          <option value="">Tous les rôles</option>
          <option value="client">Clients</option>
          <option value="vendor">Vendeurs</option>
          <option value="admin">Admins</option>
        </select>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }} className="form-select" style={{ width:'auto', minWidth:130 }}>
          <option value="">Tous statuts</option>
          <option value="active">Actifs</option>
          <option value="inactive">Inactifs</option>
          <option value="suspended">Suspendus</option>
        </select>
      </div>

      {/* Table */}
      <div style={{ display:'flex', gap:'1rem' }}>
        <div style={{ flex:1, minWidth:0 }}>
          {loading ? (
            <div style={{ display:'flex', flexDirection:'column', gap:'0.5rem' }}>
              {[...Array(8)].map((_,i) => <div key={i} className="skeleton" style={{ height:56, borderRadius:'var(--radius-md)' }} />)}
            </div>
          ) : users.length === 0 ? (
            <div className="empty-state"><div className="empty-state-icon"><Users /></div><h3>Aucun utilisateur</h3></div>
          ) : (
            <>
              <div style={{ display:'flex', flexDirection:'column', gap:'0.375rem' }}>
                {users.map(user => {
                  const status = getStatus(user);
                  const isSelected = selectedUser?.id === user.id;
                  return (
                    <div key={user.id} onClick={() => setSelectedUser(isSelected ? null : user)}
                      style={{ background: isSelected ? 'var(--clr-primary-light)' : 'var(--clr-surface)', borderRadius:'var(--radius-md)', border:`1.5px solid ${isSelected ? 'var(--clr-primary)' : 'var(--clr-border)'}`, padding:'0.75rem', display:'flex', alignItems:'center', gap:'0.75rem', cursor:'pointer', transition:'all 0.15s' }}>
                      <div className="avatar avatar-sm" style={{ flexShrink:0, background: user.role==='admin' ? '#7C3AED' : user.role==='vendor' ? '#F59E0B' : 'var(--clr-primary-light)', color: user.role === 'client' ? 'var(--clr-primary)' : '#fff' }}>
                        {user.full_name[0]}
                      </div>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontWeight:600, fontSize:'0.875rem', display:'flex', alignItems:'center', gap:'0.5rem', flexWrap:'wrap' }}>
                          <span className="truncate">{user.full_name}</span>
                          <span className={`badge ${ROLE_BADGE[user.role]}`} style={{ fontSize:'0.65rem', flexShrink:0 }}>{ROLE_LABEL[user.role]}</span>
                        </div>
                        <div style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)' }} className="truncate">{user.email}</div>
                      </div>
                      <span className={`badge ${status.class}`} style={{ fontSize:'0.68rem', flexShrink:0 }}>{status.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {pagination && pagination.totalPages > 1 && (
                <div className="pagination">
                  <button onClick={() => setPage(p => p-1)} disabled={!pagination.hasPrev} className="pagination-btn"><ChevronLeft size={14} /></button>
                  <span style={{ fontSize:'0.8rem', color:'var(--clr-text-muted)' }}>Page {pagination.page} / {pagination.totalPages}</span>
                  <button onClick={() => setPage(p => p+1)} disabled={!pagination.hasNext} className="pagination-btn"><ChevronRight size={14} /></button>
                </div>
              )}
            </>
          )}
        </div>

        {/* User detail panel */}
        {selectedUser && (
          <div style={{ width:260, flexShrink:0 }} className="fade-in">
            <div className="card">
              <div style={{ padding:'1.25rem', textAlign:'center', borderBottom:'1px solid var(--clr-border)' }}>
                <button onClick={() => setSelectedUser(null)} style={{ position:'absolute', top:0, right:0, background:'none', border:'none', cursor:'pointer', padding:'0.5rem' }}></button>
                <div className="avatar avatar-lg" style={{ margin:'0 auto 0.75rem', background: selectedUser.role==='admin' ? '#7C3AED' : 'var(--clr-primary)', color:'#fff' }}>
                  {selectedUser.full_name[0]}
                </div>
                <div style={{ fontWeight:700 }}>{selectedUser.full_name}</div>
                <div style={{ fontSize:'0.75rem', color:'var(--clr-text-muted)', marginBottom:'0.5rem' }}>{selectedUser.email}</div>
                <span className={`badge ${ROLE_BADGE[selectedUser.role]}`}>{ROLE_LABEL[selectedUser.role]}</span>
              </div>
              <div style={{ padding:'1rem' }}>
                <div style={{ fontSize:'0.75rem', display:'flex', flexDirection:'column', gap:'0.5rem', marginBottom:'1rem' }}>
                  {[
                    { label:'Genre', value:selectedUser.gender||'—' },
                    { label:'Âge', value:selectedUser.age||'—' },
                    { label:'Téléphone', value:selectedUser.phone||'—' },
                    { label:'Inscrit le', value:new Date(selectedUser.created_at).toLocaleDateString('fr-FR') },
                    { label:'Statut', value: getStatus(selectedUser).label },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ display:'flex', justifyContent:'space-between' }}>
                      <span style={{ color:'var(--clr-text-muted)' }}>{label}</span>
                      <span style={{ fontWeight:600 }}>{value}</span>
                    </div>
                  ))}
                </div>

                {selectedUser.role !== 'admin' && (
                  <div style={{ display:'flex', flexDirection:'column', gap:'0.375rem' }}>
                    <button onClick={() => handleToggleActive(selectedUser)} className={`btn btn-sm ${selectedUser.is_active ? 'btn-ghost' : 'btn-primary'}`} style={{ width:'100%', justifyContent:'center' }}>
                      {selectedUser.is_active ? <><UserX size={13} /> Désactiver</> : <><UserCheck size={13} /> Activer</>}
                    </button>
                    {selectedUser.is_suspended ? (
                      <button onClick={() => handleUnsuspend(selectedUser)} className="btn btn-sm" style={{ width:'100%', justifyContent:'center', background:'#DCFCE7', color:'#166534', border:'none' }}>
                        <Shield size={13} /> Lever suspension
                      </button>
                    ) : (
                      <button onClick={() => setSuspendModal(selectedUser)} className="btn btn-sm" style={{ width:'100%', justifyContent:'center', background:'#FEF3C7', color:'#92400E', border:'none' }}>
                        <UserX size={13} /> Suspendre
                      </button>
                    )}
                    <button onClick={() => handleDelete(selectedUser)} className="btn btn-danger btn-sm" style={{ width:'100%', justifyContent:'center' }}>
                      <Trash2 size={13} /> Supprimer
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {suspendModal && <SuspendModal user={suspendModal} onClose={() => setSuspendModal(null)} onDone={handleSuspendDone} />}
    </div>
  );
}
