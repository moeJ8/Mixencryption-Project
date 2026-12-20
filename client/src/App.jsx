import { BrowserRouter } from 'react-router-dom';
import AuthToastSync from './components/auth/AuthToastSync';
import RouteDocumentTitle from './components/routing/RouteDocumentTitle';
import ScrollToTop from './components/routing/ScrollToTop';
import { ApiStatusProvider } from './context/ApiStatusContext';
import { AuthProvider } from './context/AuthContext';
import { CryptoSessionProvider } from './context/CryptoSessionContext';
import { ThemeTransitionProvider } from './context/ThemeTransitionContext';
import AppRoutes from './routes/AppRoutes';
import { ThemedToaster } from './theme/toast';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CryptoSessionProvider>
        <ApiStatusProvider>
          <ThemeTransitionProvider>
            <RouteDocumentTitle />
            <ScrollToTop />
            <ThemedToaster />
            <AuthToastSync />
            <AppRoutes />
          </ThemeTransitionProvider>
        </ApiStatusProvider>
        </CryptoSessionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
