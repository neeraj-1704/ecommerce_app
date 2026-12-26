import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { LoginPromptToast } from './LoginPromptToast';
import { AIAssistantWidget } from '../ai/AIAssistantWidget';
import { ErrorBoundary } from '../ui/ErrorBoundary';

export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 transition-colors duration-200 dark:bg-stone-950">
      <Header />
      <main className="flex-1">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <CartDrawer />
      <LoginPromptToast />
      <AIAssistantWidget />
    </div>
  );
}
