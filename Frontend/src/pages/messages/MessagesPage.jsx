import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { messageAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  ArrowLeft, Send, Image, ShoppingBag, Search,
  Check, CheckCheck, Circle, Loader2, X, MessageSquare
} from 'lucide-react';
import toast from 'react-hot-toast';

// ── Bulle de message ───────────────────────────────────────────────────────
function MessageBubble({ msg, isOwn }) {
  const time = new Date(msg.created_at).toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' });
  return (
    <div style={{ display:'flex', justifyContent: isOwn ? 'flex-end' : 'flex-start', marginBottom:'4px', padding:'0 0.75rem' }}>
      {!isOwn && (
        <div style={{ width:28, height:28, borderRadius:'50%', background:'var(--clr-primary-light)', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--clr-primary)', fontWeight:700, fontSize:'0.7rem', flexShrink:0, marginRight:'6px', alignSelf:'flex-end', marginBottom:2 }}>
          {msg.sender_avatar
            ? <img src={msg.sender_avatar} alt="" style={{ width:'100%', height:'100%', borderRadius:'50%', objectFit:'cover' }}/>
            : msg.sender_name?.[0]
          }
        </div>
      )}
      <div style={{ maxWidth:'72%' }}>
        <div style={{
          padding: msg.type === 'image' ? '4px' : '8px 12px',
          borderRadius: isOwn ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
          background: isOwn ? 'var(--clr-primary)' : 'var(--clr-surface)',
          color: isOwn ? '#fff' : 'var(--clr-text)',
          border: isOwn ? 'none' : '1px solid var(--clr-border)',
          boxShadow: '0 1px 2px rgba(0,0,0,0.08)',
          wordBreak: 'break-word',
        }}>
          {msg.type === 'image' && msg.image_url ? (
            <img src={msg.image_url} alt="image" style={{ maxWidth:220, borderRadius:12, display:'block', cursor:'pointer' }}
              onClick={() => window.open(msg.image_url, '_blank')}/>
          ) : (
            <span style={{ fontSize:'0.9rem', lineHeight:1.5 }}>{msg.content}</span>
          )}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:'4px', justifyContent: isOwn ? 'flex-end' : 'flex-start', marginTop:2, padding:'0 4px' }}>
          <span style={{ fontSize:'0.65rem', color:'var(--clr-text-muted)' }}>{time}</span>
          {isOwn && (
            msg.is_read
              ? <CheckCheck size={12} color="var(--clr-primary)" />
              : <Check size={12} color="var(--clr-text-muted)" />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Item conversation dans la liste ───────────────────────────────────────
function ConvItem({ conv, isActive, onClick, currentUserId, isOnline }) {
  const isClient = conv.client_id === currentUserId;
  const otherName   = isClient ? conv.vendor_name  : conv.client_name;
  const otherAvatar = isClient ? conv.vendor_avatar : conv.client_avatar;
  const otherId     = isClient ? conv.vendor_id     : conv.client_id;
  const unread      = isClient ? conv.client_unread : conv.vendor_unread;
  const online      = isOnline(otherId);

  return (
    <div onClick={onClick} style={{
      display:'flex', alignItems:'center', gap:'0.75rem',
      padding:'0.875rem 1rem', cursor:'pointer',
      background: isActive ? 'var(--clr-primary-light)' : 'transparent',
      borderLeft: isActive ? '3px solid var(--clr-primary)' : '3px solid transparent',
      transition:'all 0.15s',
    }}>
      <div style={{ position:'relative', flexShrink:0 }}>
        <div style={{ width:44, height:44, borderRadius:'50%', background:'var(--clr-surface-2)', overflow:'hidden', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'var(--clr-primary)', fontSize:'1rem' }}>
          {otherAvatar
            ? <img src={otherAvatar} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
            : otherName?.[0]
          }
        </div>
        {online && <span style={{ position:'absolute', bottom:1, right:1, width:10, height:10, borderRadius:'50%', background:'#22C55E', border:'2px solid var(--clr-surface)' }}/>}
      </div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2px' }}>
          <span style={{ fontWeight: unread > 0 ? 700 : 500, fontSize:'0.875rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', color:'var(--clr-text)' }}>{otherName}</span>
          <span style={{ fontSize:'0.65rem', color:'var(--clr-text-muted)', flexShrink:0, marginLeft:'0.5rem' }}>
            {conv.last_message_at ? new Date(conv.last_message_at).toLocaleTimeString('fr-FR', { hour:'2-digit', minute:'2-digit' }) : ''}
          </span>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span style={{ fontSize:'0.78rem', color: unread > 0 ? 'var(--clr-text)' : 'var(--clr-text-muted)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', fontWeight: unread > 0 ? 600 : 400 }}>
            {conv.last_message_preview || 'Nouvelle conversation'}
          </span>
          {unread > 0 && (
            <span style={{ flexShrink:0, marginLeft:'0.5rem', background:'var(--clr-primary)', color:'#fff', borderRadius:'50%', width:18, height:18, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'0.65rem', fontWeight:800 }}>
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── PAGE PRINCIPALE ────────────────────────────────────────────────────────
export default function MessagesPage() {
  const { user }   = useAuth();
  const navigate   = useNavigate();
  const [searchParams] = useSearchParams();
  const { on, joinConversation, leaveConversation, sendMessage: socketSend, startTyping, stopTyping, markRead, isOnline, setTotalUnread } = useSocket();

  const [conversations, setConversations] = useState([]);
  const [activeConvId, setActiveConvId]   = useState(null);
  const [messages, setMessages]           = useState([]);
  const [input, setInput]                 = useState('');
  const [imageFile, setImageFile]         = useState(null);
  const [imagePreview, setImagePreview]   = useState(null);
  const [loadingConvs, setLoadingConvs]   = useState(true);
  const [loadingMsgs, setLoadingMsgs]     = useState(false);
  const [sending, setSending]             = useState(false);
  const [typingUsers, setTypingUsers]     = useState({});
  const [search, setSearch]               = useState('');
  const [showList, setShowList]           = useState(true);

  const messagesEndRef  = useRef(null);
  const typingTimerRef  = useRef(null);
  const fileInputRef    = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior:'smooth' });
  }, []);

  // Charger conversations
  useEffect(() => {
    messageAPI.getConversations()
      .then(r => setConversations(r.data.data))
      .finally(() => setLoadingConvs(false));
  }, []);

  // Gérer le paramètre URL ?conv=id
  useEffect(() => {
    const convId = searchParams.get('conv');
    if (convId && conversations.length) {
      openConversation(convId);
    }
  }, [searchParams, conversations]);

  // Socket listeners
  useEffect(() => {
    const offNew = on('message:new', (msg) => {
      setMessages(prev => {
        if (prev.find(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      // Mettre à jour preview conversation
      setConversations(prev => prev.map(c =>
        c.id === msg.conversation_id
          ? { ...c, last_message_preview: msg.type === 'image' ? '📷 Image' : msg.content, last_message_at: msg.created_at }
          : c
      ));
      scrollToBottom();
    });

    const offTypingStart = on('typing:start', ({ userId: uid, conversationId }) => {
      setTypingUsers(p => ({ ...p, [conversationId]: uid }));
    });
    const offTypingStop = on('typing:stop', ({ conversationId }) => {
      setTypingUsers(p => { const n = {...p}; delete n[conversationId]; return n; });
    });
    const offRead = on('messages:read', ({ conversationId }) => {
      setMessages(prev => prev.map(m =>
        m.conversation_id === conversationId ? { ...m, is_read: true } : m
      ));
    });
    const offNotif = on('notification:message', ({ conversationId, message }) => {
      if (conversationId !== activeConvId) {
        setConversations(prev => prev.map(c => {
          if (c.id !== conversationId) return c;
          const isClient = c.client_id === user.id;
          return { ...c, [isClient ? 'client_unread' : 'vendor_unread']: (isClient ? c.client_unread : c.vendor_unread) + 1, last_message_preview: message.content, last_message_at: message.created_at };
        }));
        setTotalUnread(p => p + 1);
      }
    });

    return () => { offNew(); offTypingStart(); offTypingStop(); offRead(); offNotif(); };
  }, [on, activeConvId, user.id, scrollToBottom, setTotalUnread]);

  useEffect(() => { scrollToBottom(); }, [messages, scrollToBottom]);

  const openConversation = async (convId) => {
    if (activeConvId) leaveConversation(activeConvId);
    setActiveConvId(convId);
    setMessages([]);
    setLoadingMsgs(true);
    setShowList(false);

    try {
      joinConversation(convId);
      const r = await messageAPI.getMessages(convId);
      setMessages(r.data.data);
      markRead(convId);
      // Reset unread dans la liste locale
      setConversations(prev => prev.map(c => {
        if (c.id !== convId) return c;
        const isClient = c.client_id === user.id;
        const unreadDelta = isClient ? c.client_unread : c.vendor_unread;
        setTotalUnread(p => Math.max(0, p - unreadDelta));
        return { ...c, client_unread: isClient ? 0 : c.client_unread, vendor_unread: !isClient ? 0 : c.vendor_unread };
      }));
    } finally {
      setLoadingMsgs(false);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !imageFile) || !activeConvId || sending) return;
    setSending(true);
    stopTyping(activeConvId);

    try {
      if (imageFile) {
        // Envoyer image via REST
        const fd = new FormData();
        fd.append('image', imageFile);
        if (input.trim()) fd.append('content', input.trim());
        const r = await messageAPI.sendMessage(activeConvId, fd);
        // Socket diffuse, mais on ajoute localement en fallback
        setMessages(prev => prev.find(m => m.id === r.data.data.id) ? prev : [...prev, r.data.data]);
        setImageFile(null);
        setImagePreview(null);
      } else {
        // Envoyer via Socket
        socketSend(activeConvId, input.trim());
      }
      setInput('');
    } catch {
      toast.error('Erreur envoi.');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!activeConvId) return;
    startTyping(activeConvId);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => stopTyping(activeConvId), 2000);
  };

  const handleImageSelect = (e) => {
    const f = e.target.files[0];
    if (f) { setImageFile(f); setImagePreview(URL.createObjectURL(f)); }
  };

  const activeConv = conversations.find(c => c.id === activeConvId);
  const otherPerson = activeConv
    ? (activeConv.client_id === user.id
        ? { name: activeConv.vendor_name, avatar: activeConv.vendor_avatar, id: activeConv.vendor_id }
        : { name: activeConv.client_name, avatar: activeConv.client_avatar, id: activeConv.client_id })
    : null;

  const filteredConvs = conversations.filter(c => {
    if (!search) return true;
    const other = c.client_id === user.id ? c.vendor_name : c.client_name;
    return other?.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div style={{ height:'100vh', display:'flex', flexDirection:'column', background:'var(--clr-bg)' }}>
      {/* Topbar global */}
      <div style={{ background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', height:56, display:'flex', alignItems:'center', padding:'0 1rem', gap:'0.75rem', flexShrink:0 }}>
        <Link to="/" style={{ display:'flex', alignItems:'center', gap:'0.5rem', textDecoration:'none' }}>
          <div style={{ width:30, height:30, borderRadius:8, background:'var(--clr-primary)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <ShoppingBag size={15} color="#fff"/>
          </div>
          <span style={{ fontWeight:800, fontSize:'1rem', color:'var(--clr-text)' }}>Wahonù</span>
        </Link>
        <span style={{ color:'var(--clr-border)' }}>|</span>
        <span style={{ fontWeight:700, fontSize:'0.9rem', color:'var(--clr-text)' }}>Messages</span>
        <div style={{ marginLeft:'auto', display:'flex', alignItems:'center', gap:'0.5rem' }}>
          <Link to="/" style={{ fontSize:'0.8rem', color:'var(--clr-text-secondary)', textDecoration:'none', display:'flex', alignItems:'center', gap:'0.3rem' }}>
            <ArrowLeft size={14}/> Retour
          </Link>
        </div>
      </div>

      {/* Corps principal */}
      <div style={{ flex:1, display:'flex', overflow:'hidden' }}>

        {/* ── LISTE CONVERSATIONS ── */}
        <div style={{
          width: 300, flexShrink:0, borderRight:'1px solid var(--clr-border)',
          background:'var(--clr-surface)', display:'flex', flexDirection:'column',
          ...(window.innerWidth < 768 && !showList ? { display:'none' } : {}),
        }}>
          {/* Search */}
          <div style={{ padding:'0.75rem', borderBottom:'1px solid var(--clr-border)' }}>
            <div style={{ position:'relative' }}>
              <Search size={14} style={{ position:'absolute', left:'0.75rem', top:'50%', transform:'translateY(-50%)', color:'var(--clr-text-muted)', pointerEvents:'none' }}/>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Rechercher…" style={{ width:'100%', padding:'0.5rem 0.75rem 0.5rem 2.25rem', border:'1px solid var(--clr-border)', borderRadius:'var(--radius-full)', fontSize:'0.82rem', background:'var(--clr-surface-2)', outline:'none', color:'var(--clr-text)' }}/>
            </div>
          </div>

          {/* Liste */}
          <div style={{ flex:1, overflowY:'auto' }}>
            {loadingConvs ? (
              <div style={{ padding:'1rem', display:'flex', flexDirection:'column', gap:'0.75rem' }}>
                {[...Array(4)].map((_,i) => <div key={i} className="skeleton" style={{ height:56, borderRadius:'var(--radius-md)' }}/>)}
              </div>
            ) : filteredConvs.length === 0 ? (
              <div style={{ padding:'2rem', textAlign:'center', color:'var(--clr-text-muted)' }}>
                <MessageSquare size={32} style={{ opacity:0.3, margin:'0 auto 0.75rem' }}/>
                <p style={{ fontSize:'0.85rem' }}>Aucune conversation</p>
              </div>
            ) : (
              filteredConvs.map(conv => (
                <ConvItem
                  key={conv.id}
                  conv={conv}
                  isActive={conv.id === activeConvId}
                  onClick={() => openConversation(conv.id)}
                  currentUserId={user.id}
                  isOnline={isOnline}
                />
              ))
            )}
          </div>
        </div>

        {/* ── FENÊTRE CHAT ── */}
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', ...(window.innerWidth < 768 && showList ? { display:'none' } : {}) }}>
          {!activeConvId ? (
            <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', color:'var(--clr-text-muted)', gap:'0.75rem', background:'var(--clr-surface-2)' }}>
              <div style={{ width:80, height:80, borderRadius:'50%', background:'var(--clr-surface)', display:'flex', alignItems:'center', justifyContent:'center', border:'2px solid var(--clr-border)' }}>
                <MessageSquare size={36} style={{ opacity:0.3 }}/>
              </div>
              <p style={{ fontSize:'0.9rem', fontWeight:500 }}>Sélectionnez une conversation</p>
              <p style={{ fontSize:'0.8rem', opacity:0.7 }}>ou démarrez-en une depuis une boutique</p>
            </div>
          ) : (
            <>
              {/* Header chat */}
              <div style={{ padding:'0.75rem 1rem', background:'var(--clr-surface)', borderBottom:'1px solid var(--clr-border)', display:'flex', alignItems:'center', gap:'0.75rem', flexShrink:0 }}>
                <button onClick={() => { setShowList(true); setActiveConvId(null); }} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-text-secondary)', display:'flex', padding:'0.25rem' }} className="mobile-back-btn">
                  <ArrowLeft size={18}/>
                </button>
                <div style={{ position:'relative' }}>
                  <div style={{ width:38, height:38, borderRadius:'50%', background:'var(--clr-primary-light)', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'var(--clr-primary)', overflow:'hidden' }}>
                    {otherPerson?.avatar
                      ? <img src={otherPerson.avatar} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }}/>
                      : otherPerson?.name?.[0]
                    }
                  </div>
                  {isOnline(otherPerson?.id) && (
                    <span style={{ position:'absolute', bottom:0, right:0, width:10, height:10, borderRadius:'50%', background:'#22C55E', border:'2px solid var(--clr-surface)' }}/>
                  )}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:'0.9rem' }}>{otherPerson?.name}</div>
                  <div style={{ fontSize:'0.72rem', color: isOnline(otherPerson?.id) ? '#22C55E' : 'var(--clr-text-muted)' }}>
                    {typingUsers[activeConvId]
                      ? <span style={{ fontStyle:'italic' }}>en train d'écrire…</span>
                      : isOnline(otherPerson?.id) ? 'En ligne' : 'Hors ligne'
                    }
                  </div>
                </div>
                {activeConv?.shop_name && (
                  <span style={{ fontSize:'0.72rem', color:'var(--clr-text-muted)', background:'var(--clr-surface-2)', padding:'0.2rem 0.6rem', borderRadius:'var(--radius-full)', border:'1px solid var(--clr-border)' }}>
                    🏪 {activeConv.shop_name}
                  </span>
                )}
              </div>

              {/* Messages */}
              <div style={{ flex:1, overflowY:'auto', padding:'0.75rem 0', background:'#F0EBE3' }}>
                {loadingMsgs ? (
                  <div style={{ display:'flex', justifyContent:'center', padding:'2rem' }}>
                    <Loader2 size={24} className="spinner" style={{ animation:'spin 0.7s linear infinite', color:'var(--clr-primary)' }}/>
                  </div>
                ) : messages.length === 0 ? (
                  <div style={{ textAlign:'center', padding:'3rem 1rem', color:'var(--clr-text-muted)' }}>
                    <div style={{ fontSize:'2.5rem', marginBottom:'0.75rem' }}>👋</div>
                    <p style={{ fontSize:'0.875rem' }}>Début de la conversation.<br/>Envoyez un message !</p>
                  </div>
                ) : (
                  <>
                    {messages.map((msg, idx) => {
                      const prevMsg = messages[idx - 1];
                      const showDate = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
                      return (
                        <div key={msg.id}>
                          {showDate && (
                            <div style={{ textAlign:'center', margin:'0.75rem 0', fontSize:'0.72rem', color:'var(--clr-text-muted)' }}>
                              <span style={{ background:'rgba(255,255,255,0.7)', padding:'0.2rem 0.75rem', borderRadius:'var(--radius-full)' }}>
                                {new Date(msg.created_at).toLocaleDateString('fr-FR', { weekday:'long', day:'numeric', month:'long' })}
                              </span>
                            </div>
                          )}
                          <MessageBubble msg={msg} isOwn={msg.sender_id === user.id}/>
                        </div>
                      );
                    })}
                    {typingUsers[activeConvId] && (
                      <div style={{ display:'flex', alignItems:'center', gap:'6px', padding:'4px 1rem 4px 1.5rem' }}>
                        <div style={{ background:'var(--clr-surface)', borderRadius:'18px 18px 18px 4px', padding:'8px 14px', border:'1px solid var(--clr-border)', display:'flex', gap:'4px' }}>
                          {[0,1,2].map(i => (
                            <span key={i} style={{ width:7, height:7, borderRadius:'50%', background:'var(--clr-text-muted)', display:'inline-block', animation:`bounce 1.2s ease ${i*0.2}s infinite` }}/>
                          ))}
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef}/>
                  </>
                )}
              </div>

              {/* Preview image */}
              {imagePreview && (
                <div style={{ padding:'0.5rem 1rem', background:'var(--clr-surface)', borderTop:'1px solid var(--clr-border)', display:'flex', alignItems:'center', gap:'0.75rem' }}>
                  <img src={imagePreview} alt="preview" style={{ height:56, borderRadius:8, objectFit:'cover' }}/>
                  <div style={{ flex:1, fontSize:'0.8rem', color:'var(--clr-text-secondary)' }}>{imageFile?.name}</div>
                  <button onClick={() => { setImageFile(null); setImagePreview(null); }} style={{ background:'none', border:'none', cursor:'pointer', color:'var(--clr-error)' }}><X size={16}/></button>
                </div>
              )}

              {/* Input bar */}
              <div style={{ padding:'0.75rem', background:'var(--clr-surface)', borderTop:'1px solid var(--clr-border)', display:'flex', alignItems:'flex-end', gap:'0.5rem', flexShrink:0 }}>
                <button onClick={() => fileInputRef.current?.click()} style={{ width:38, height:38, borderRadius:'50%', background:'var(--clr-surface-2)', border:'1px solid var(--clr-border)', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'var(--clr-text-secondary)', flexShrink:0 }}>
                  <Image size={17}/>
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageSelect} style={{ display:'none' }}/>
                <textarea
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  placeholder="Écrire un message…"
                  rows={1}
                  style={{ flex:1, border:'1px solid var(--clr-border)', borderRadius:20, padding:'0.6rem 1rem', fontSize:'0.9rem', outline:'none', resize:'none', fontFamily:'var(--font-sans)', background:'var(--clr-surface-2)', color:'var(--clr-text)', maxHeight:120, overflowY:'auto', lineHeight:1.5 }}
                />
                <button onClick={handleSend} disabled={(!input.trim() && !imageFile) || sending}
                  style={{ width:40, height:40, borderRadius:'50%', background: (!input.trim() && !imageFile) ? 'var(--clr-border)' : 'var(--clr-primary)', border:'none', display:'flex', alignItems:'center', justifyContent:'center', cursor: (!input.trim() && !imageFile) ? 'default' : 'pointer', transition:'background 0.2s', flexShrink:0 }}>
                  {sending
                    ? <Loader2 size={17} color="#fff" style={{ animation:'spin 0.7s linear infinite' }}/>
                    : <Send size={17} color={(!input.trim() && !imageFile) ? 'var(--clr-text-muted)' : '#fff'} style={{ transform:'translateX(1px)' }}/>
                  }
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes bounce {
          0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-6px)}
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @media (max-width: 768px) {
          .mobile-back-btn { display: flex !important; }
        }
        @media (min-width: 769px) {
          .mobile-back-btn { display: none !important; }
        }
      `}</style>
    </div>
  );
}
