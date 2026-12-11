import {Route, Routes} from 'react-router-dom';
import {Layout} from './components/Layout';
import {ProtectedRoute} from './components/ProtectedRoute';
import {CartPage} from './pages/CartPage';
import {CatalogPage} from './pages/CatalogPage';
import {HomePage} from './pages/HomePage';
import {LoginPage} from './pages/LoginPage';
import {NotFoundPage} from './pages/NotFoundPage';
import {OrderDetailPage} from './pages/OrderDetailPage';

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="cart" element={<CartPage />} />
          <Route path="orders/:number" element={<OrderDetailPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
