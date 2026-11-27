import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Multiview Calendar',
  description: 'Broadcast multiview scheduling tool',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="main-header">
          <span className="logo-text">Multiview Calendar</span>
          <div className="flex items-center gap-3">
            <span className="status-dot ready" />
            <span className="text-sm text-secondary">R&C -WB</span>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
