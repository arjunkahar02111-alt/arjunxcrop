import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { AboutPage } from './pages/AboutPage';
import { FaqPage } from './pages/FaqPage';
import { ContactPage } from './pages/ContactPage';
import { SignInPage } from './pages/SignInPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminPage } from './pages/AdminPage';
import { OsintPage } from './pages/OsintPage';
import { LegalDocumentPage } from './pages/LegalDocumentPage';

export function App() {
  return (
    <MotionConfig reducedMotion="never">
      <AuthProvider>
        <StoreProvider>
          <ToastProvider>
            <BrowserRouter>
              <AppShell>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/products" element={<ProductsPage />} />
                  <Route path="/products/:slug" element={<ProductDetailPage />} />
                  <Route path="/cart" element={<CartPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/signin" element={<SignInPage />} />
                  <Route path="/dashboard" element={<DashboardPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="/osint" element={<OsintPage />} />
                  <Route path="/osint-terms" element={<LegalDocumentPage docKey="osint-terms" />} />
                  <Route path="/osint-docs" element={<LegalDocumentPage docKey="osint-docs" />} />
                  <Route path="/terms" element={<LegalDocumentPage docKey="terms" />} />
                  <Route path="/reseller-terms" element={<LegalDocumentPage docKey="reseller-terms" />} />
                  <Route path="/privacy" element={<LegalDocumentPage docKey="privacy" />} />
                  <Route path="/rules" element={<LegalDocumentPage docKey="rules" />} />
                  <Route path="/client-rules" element={<LegalDocumentPage docKey="client-rules" />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AppShell>
            </BrowserRouter>
          </ToastProvider>
        </StoreProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
export default App;
