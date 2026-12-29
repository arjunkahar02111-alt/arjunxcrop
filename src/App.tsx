import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { HomePage } from './pages/HomePage';

// Lazy-load secondary routes so initial landing JS stays fast & lean
const ProductsPage = lazy(() =>
  import('./pages/ProductsPage').then((m) => ({ default: m.ProductsPage }))
);
const ProductDetailPage = lazy(() =>
  import('./pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage }))
);
const CartPage = lazy(() =>
  import('./pages/CartPage').then((m) => ({ default: m.CartPage }))
);
const AboutPage = lazy(() =>
  import('./pages/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const FaqPage = lazy(() =>
  import('./pages/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const SignInPage = lazy(() =>
  import('./pages/SignInPage').then((m) => ({ default: m.SignInPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((m) => ({ default: m.AdminPage }))
);
const OsintPage = lazy(() =>
  import('./pages/OsintPage').then((m) => ({ default: m.OsintPage }))
);
const LegalDocumentPage = lazy(() =>
  import('./pages/LegalDocumentPage').then((m) => ({ default: m.LegalDocumentPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const ChangelogPage = lazy(() =>
  import('./pages/ChangelogPage').then((m) => ({ default: m.ChangelogPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center pt-24">
      <Loader2 className="h-6 w-6 animate-spin text-red-400" aria-label="Loading page" />
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="never">
        <AuthProvider>
          <StoreProvider>
            <ToastProvider>
              <NotificationProvider>
                <BrowserRouter>
                  <AppShell>
                    <Suspense fallback={<RouteFallback />}>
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
                        <Route path="/changelog" element={<ChangelogPage />} />
                        <Route path="/osint-terms" element={<LegalDocumentPage docKey="osint-terms" />} />
                        <Route path="/osint-docs" element={<LegalDocumentPage docKey="osint-docs" />} />
                        <Route path="/terms" element={<LegalDocumentPage docKey="terms" />} />
                        <Route path="/reseller-terms" element={<LegalDocumentPage docKey="reseller-terms" />} />
                        <Route path="/privacy" element={<LegalDocumentPage docKey="privacy" />} />
                        <Route path="/rules" element={<LegalDocumentPage docKey="rules" />} />
                        <Route path="/client-rules" element={<LegalDocumentPage docKey="client-rules" />} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                    </Suspense>
                  </AppShell>
                </BrowserRouter>
              </NotificationProvider>
            </ToastProvider>
          </StoreProvider>
        </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
export default App;
