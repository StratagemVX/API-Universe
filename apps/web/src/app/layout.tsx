import type { Metadata } from 'next';
import { JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { LearnerProvider } from '@/components/LearnerProvider';
import { AppShell } from '@/components/AppShell';

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'API Universe — Zero-to-Mastery Interactive API Engineering Laboratory',
  description: 'Interactive computer science textbook and live API engineering laboratory covering REST, GraphQL, gRPC, WebSockets, Security, and Distributed Systems.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jetbrainsMono.variable}>
      <body>
        <LearnerProvider>
          <AppShell>{children}</AppShell>
        </LearnerProvider>
      </body>
    </html>
  );
}
