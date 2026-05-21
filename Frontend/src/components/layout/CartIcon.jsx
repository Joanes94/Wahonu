import { Link } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../../context/CartContext';

export default function CartIcon() {
  const { itemCount } = useCart();
  return (
    <Link to="/cart" style={{ position:'relative', display:'flex', alignItems:'center', justifyContent:'center', width:38, height:38, borderRadius:'var(--radius-md)', border:'1px solid var(--clr-border)', background:'var(--clr-surface)', color:'var(--clr-text-secondary)', textDecoration:'none', transition:'all 0.2s' }}>
      <ShoppingCart size={17} />
      {itemCount > 0 && (
        <span style={{ position:'absolute', top:-6, right:-6, width:18, height:18, borderRadius:'50%', background:'var(--clr-primary)', color:'#fff', fontSize:'0.65rem', fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center', border:'2px solid var(--clr-surface)' }}>
          {itemCount > 9 ? '9+' : itemCount}
        </span>
      )}
    </Link>
  );
}
