import { Link } from 'react-router-dom';
import { MessageSquare } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';

export default function MessageIcon({ style = {} }) {
  const { totalUnread } = useSocket();
  return (
    <Link to="/messages" style={{ position:'relative', display:'flex', alignItems:'center', justifyContent:'center', width:38, height:38, borderRadius:'var(--radius-md)', border:'1px solid var(--clr-border)', background:'var(--clr-surface)', color:'var(--clr-text-secondary)', textDecoration:'none', transition:'all 0.2s', ...style }}>
      <MessageSquare size={17}/>
      {totalUnread > 0 && (
        <span style={{ position:'absolute', top:-6, right:-6, minWidth:18, height:18, borderRadius:999, background:'#EF4444', color:'#fff', fontSize:'0.65rem', fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center', padding:'0 4px', border:'2px solid var(--clr-surface)' }}>
          {totalUnread > 9 ? '9+' : totalUnread}
        </span>
      )}
    </Link>
  );
}
