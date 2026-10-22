import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import Providers from './providers';
import Aviso from '@/components/Aviso';

// Fuentes guardadas en el proyecto (no dependen de Google Fonts al publicar)
const display = localFont({ src: './fonts/big-shoulders-display.woff2', weight: '600 900', variable: '--f-display', display: 'swap' });
const body = localFont({ src: './fonts/hanken-grotesk.woff2', weight: '400 700', variable: '--f-body', display: 'swap' });
const mono = localFont({ src: [{ path: './fonts/ibm-plex-mono-400.woff2', weight: '400' }, { path: './fonts/ibm-plex-mono-500.woff2', weight: '500' }], variable: '--f-mono', display: 'swap' });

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
