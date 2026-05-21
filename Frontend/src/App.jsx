import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth }             from './context/AuthContext';
import { CartProvider }                      from './context/CartContext';
import { SocketProvider }                    from './context/SocketContext';
import { NotificationProvider }              from './context/NotificationContext';

// Auth
import LoginPage          from './pages/auth/LoginPage';
import RegisterPage       from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage  from './pages/auth/ResetPasswordPage';

// Vendor
import VendorDashboard from './pages/vendor/VendorDashboard';
import VendorShops     from './pages/vendor/VendorShops';
import VendorProducts  from './pages/vendor/VendorProducts';
import VendorProfile   from './pages/vendor/VendorProfile';
import VendorOrders    from './pages/vendor/VendorOrders';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers     from './pages/admin/AdminUsers';
import AdminProfile   from './pages/admin/AdminProfile';
import AdminOrders    from './pages/admin/AdminOrders';

// Client / Public
import HomePage           from './pages/client/HomePage';
import ShopPage           from './pages/client/ShopPage';
import ProductPage        from './pages/client/ProductPage';
import ClientProfile      from './pages/client/ClientProfile';
import CartPage           from './pages/client/CartPage';
import CheckoutPage       from './pages/client/CheckoutPage';
import OrdersPage         from './pages/client/OrdersPage';

// Messages + Notifications
import MessagesPage       from './pages/messages/MessagesPage';
import NotificationsPage  from './pages/NotificationsPage';

// Layouts
import VendorLayout from './components/layout/VendorLayout';
import AdminLayout  from './components/layout/AdminLayout';

// ── Page 404 ────────────────────────────────────────────────────────────────
function NotFoundPage() {
  return (
    <div style={{ minHeight:'100vh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'1rem', background:'var(--clr-bg)', textAlign:'center', padding:'2rem' }}>
      <div style={{ fontSize:'5rem' }}>🌍</div>
      <h1 style={{ fontSize:'3rem', fontWeight:900, color:'var(--clr-primary)', fontFamily:'var(--font-mono)' }}>404</h1>
      <h2 style={{ fontWeight:700 }}>Page introuvable</h2>
      <p style={{ color:'var(--clr-text-muted)', maxWidth:300 }}>Cette page n'existe pas ou a été déplacée.</p>
      <a href="/" className="btn btn-primary">Retour à l'accueil</a>
    </div>
  );
}

// ── Route guards ─────────────────────────────────────────────────────────────
const PrivateRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh' }}>
      <div className="spinner" style={{ width:'2rem', height:'2rem' }}/>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) {
    if (user.role === 'vendor') return <Navigate to="/vendor" replace />;
    if (user.role === 'admin')  return <Navigate to="/admin"  replace />;
    return <Navigate to="/" replace />;
  }
  return children;
};

function AppRoutes() {
  return (
    <Routes>
      {/* ── PUBLIC ──────────────────────────────────── */}
      <Route path="/"            element={<HomePage    />} />
      <Route path="/shop/:slug"  element={<ShopPage    />} />
      <Route path="/product/:id" element={<ProductPage />} />

      {/* ── AUTH ────────────────────────────────────── */}
      <Route path="/login"                 element={<PublicRoute><LoginPage          /></PublicRoute>} />
      <Route path="/register"              element={<PublicRoute><RegisterPage       /></PublicRoute>} />
      <Route path="/forgot-password"       element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
      <Route path="/reset-password/:token" element={<PublicRoute><ResetPasswordPage  /></PublicRoute>} />

      {/* ── CLIENT ──────────────────────────────────── */}
      <Route path="/cart"          element={<CartPage />} />
      <Route path="/checkout"      element={<PrivateRoute roles={['client','admin']}><CheckoutPage /></PrivateRoute>} />
      <Route path="/orders"        element={<PrivateRoute roles={['client','admin']}><OrdersPage  /></PrivateRoute>} />
      <Route path="/profile"       element={<PrivateRoute roles={['client']}><ClientProfile /></PrivateRoute>} />

      {/* ── MESSAGES + NOTIFICATIONS ─────────────────── */}
      <Route path="/messages"      element={<PrivateRoute><MessagesPage      /></PrivateRoute>} />
      <Route path="/notifications" element={<PrivateRoute><NotificationsPage /></PrivateRoute>} />

      {/* ── VENDOR ──────────────────────────────────── */}
      <Route path="/vendor" element={<PrivateRoute roles={['vendor']}><VendorLayout /></PrivateRoute>}>
        <Route index           element={<VendorDashboard />} />
        <Route path="shops"    element={<VendorShops     />} />
        <Route path="products" element={<VendorProducts  />} />
        <Route path="orders"   element={<VendorOrders    />} />
        <Route path="profile"  element={<VendorProfile   />} />
      </Route>

      {/* ── ADMIN ───────────────────────────────────── */}
      <Route path="/admin" element={<PrivateRoute roles={['admin']}><AdminLayout /></PrivateRoute>}>
        <Route index          element={<AdminDashboard />} />
        <Route path="users"   element={<AdminUsers     />} />
        <Route path="orders"  element={<AdminOrders    />} />
        <Route path="profile" element={<AdminProfile   />} />
      </Route>

      {/* ── 404 ─────────────────────────────────────── */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <NotificationProvider>
            <CartProvider>
              <AppRoutes />
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 4000,
                  style: { fontFamily:'Sora, sans-serif', fontSize:'0.875rem', borderRadius:'12px', boxShadow:'0 10px 40px rgba(0,0,0,0.12)' },
                  success: { iconTheme: { primary:'#22C55E', secondary:'#fff' } },
                  error:   { iconTheme: { primary:'#EF4444', secondary:'#fff' } },
                }}
              />
            </CartProvider>
          </NotificationProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
