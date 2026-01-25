import './index.css';
import { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

export function App({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen">
      <Toaster position="top-right" />
      <Outlet />
    </div>
  );
}
