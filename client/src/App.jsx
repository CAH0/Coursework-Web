import { Navigate, Route, Routes } from 'react-router-dom';

import AdminRoute from './components/AdminRoute';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import Admin from './pages/Admin';
import Cart from './pages/Cart';
import Dashboard from './pages/Dashboard';
import Deliveries from './pages/Deliveries';
import ItemPage from './pages/ItemPage';
import Login from './pages/Login';
import Orders from './pages/Orders';
import Providers from './pages/Providers';
import Register from './pages/Register';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/items/:id" element={<ItemPage />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/providers" element={<Providers />} />
        <Route path="/deliveries" element={<Deliveries />} />
        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<Admin />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
