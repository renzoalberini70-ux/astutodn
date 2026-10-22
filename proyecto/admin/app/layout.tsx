import type { Metadata } from 'next';
import { Big_Shoulders_Display, Hanken_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import Providers from './providers';
import Aviso from '@/components/Aviso';

const display = Big_Shoulders_Display({ subsets: ['latin'], weight: ['800', '900'], variable: '--f-display' });
const body = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--f-body' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--f-mono' });

export const metadata: Metadata = { title: 'Panel ASTUTODN', robots: { index: false, follow: false } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <Providers>
          {children}
          <Aviso />
        </Providers>
      </body>
    </html>
  );
}
