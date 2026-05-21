import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';

const CartContext = createContext(null);
const CART_KEY = 'wahonu_cart';

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
    catch { return []; }
  });

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = useCallback((product, quantity = 1) => {
    setItems(prev => {
      const existing = prev.find(i => i.product_id === product.id);
      if (existing) {
        const newQty = existing.quantity + quantity;
        if (newQty > product.stock) {
          toast.error(`Stock maximum : ${product.stock}`);
          return prev;
        }
        toast.success('Quantité mise à jour !');
        return prev.map(i => i.product_id === product.id ? { ...i, quantity: newQty } : i);
      }
      if (quantity > product.stock) {
        toast.error(`Stock insuffisant.`);
        return prev;
      }
      // Vérifier que tous les items sont de la même boutique
      if (prev.length > 0 && prev[0].shop_id !== product.shop_id) {
        toast.error('Vous ne pouvez commander que dans une seule boutique à la fois.');
        return prev;
      }
      toast.success('Ajouté au panier !');
      return [...prev, {
        product_id:   product.id,
        name:         product.name,
        price:        parseFloat(product.price),
        image_url:    product.image_url,
        shop_id:      product.shop_id,
        shop_name:    product.shop_name,
        stock:        product.stock,
        quantity,
      }];
    });
  }, []);

  const removeItem = useCallback((product_id) => {
    setItems(prev => prev.filter(i => i.product_id !== product_id));
  }, []);

  const updateQty = useCallback((product_id, quantity) => {
    if (quantity < 1) return;
    setItems(prev => prev.map(i => {
      if (i.product_id !== product_id) return i;
      if (quantity > i.stock) { toast.error(`Stock max : ${i.stock}`); return i; }
      return { ...i, quantity };
    }));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const total     = items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);
  const shopId    = items[0]?.shop_id || null;

  return (
    <CartContext.Provider value={{ items, addItem, removeItem, updateQty, clearCart, total, itemCount, shopId }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
};
