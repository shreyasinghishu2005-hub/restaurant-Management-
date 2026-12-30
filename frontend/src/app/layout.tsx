import type { Metadata } from 'next';
import './globals.css';
import { FlowerPlatesBackdrop } from '@/components/FlowerPlatesBackdrop';
import { AuthProvider } from '@/lib/auth-context';

export const metadata: Metadata = {
  title: 'Petal & Plate — Smart Restaurant Management System',
  description:
    'Multi-Tenant Restaurant ERP, POS, Kitchen Display System (KDS), Recipe BOM Inventory, CRM, AI Forecast & Consumer QR Ordering',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-rose-300/30 selection:text-white">
        <FlowerPlatesBackdrop />
        <AuthProvider>
          <div className="relative z-10 min-h-screen">{children}</div>
        </AuthProvider>
      </body>
    </html>
  );
}
