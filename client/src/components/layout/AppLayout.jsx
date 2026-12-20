import { Outlet } from 'react-router-dom';
import Footer from '../shared/Footer';
import Navbar from '../shared/Navbar';
import { PAGE_SHELL_CLASS } from './pageShell';

export default function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className={`${PAGE_SHELL_CLASS} flex-1 px-3 py-6 sm:px-4 sm:py-10`}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
