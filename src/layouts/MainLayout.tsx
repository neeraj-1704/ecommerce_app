import { Outlet } from 'react-router-dom';
import { Header } from '@/layouts/Header';
import { Footer } from '@/layouts/Footer';
import { CartDrawer } from '@/features/cart';
import { LoginPromptToast } from '@/features/auth';
import { AIAssistantWidget } from '@/components/ai/AIAssistantWidget';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

export function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col ...">
      <Header />           {/* Always stays visible (contains <Link> / <NavLink>) */}
      <main className="flex-1">
        <ErrorBoundary>
          <Outlet />       {/* <-- The current page renders HERE */}
        </ErrorBoundary>
      </main>
      <Footer />           {/* Always stays visible (contains <Link>) */}
      <CartDrawer />       {/* Can call navigate('/cart') or navigate('/checkout') */}
      <LoginPromptToast /> {/* Contains <Link to="/register"> */}
      <AIAssistantWidget />{/* Calls navigate(action.to) */}
    </div>
  );
}
