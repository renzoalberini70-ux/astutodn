import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import Providers from './providers';
import Header from '@/components/Header';
import BarraAnuncios from '@/components/BarraAnuncios';
import ArribaAlRecargar from '@/components/ArribaAlRecargar';
import BotonWhatsapp from '@/components/BotonWhatsapp';
import Reanimar from '@/components/Reanimar';
import Footer from '@/components/Footer';
import CarritoDrawer from '@/components/CarritoDrawer';
import Aviso from '@/components/Aviso';
import VistaRapida from '@/components/VistaRapida';
import Buscador from '@/components/Buscador';
import Analytics from '@/components/Analytics';

// Fuentes guardadas en el proyecto (no dependen de Google Fonts al publicar)
const display = localFont({ src: './fonts/big-shoulders-display.woff2', weight: '600 900', variable: '--f-display', display: 'swap' });
const body = localFont({ src: './fonts/hanken-grotesk.woff2', weight: '400 700', variable: '--f-body', display: 'swap' });
const mono = localFont({ src: [{ path: './fonts/ibm-plex-mono-400.woff2', weight: '400' }, { path: './fonts/ibm-plex-mono-500.woff2', weight: '500' }], variable: '--f-mono', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'ASTUTODN · Astuto Urbano', template: '%s · ASTUTODN' },
  description: 'Ropa urbana en Federación, Entre Ríos. Oversize, denim y abrigo para el día a día.',
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#E8E5DF' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>
        <Providers>
          <ArribaAlRecargar />
          <Reanimar><BarraAnuncios /></Reanimar>
          <Header />
          <main>{children}</main>
          <Footer />
          <CarritoDrawer />
          <VistaRapida />
          <Buscador />
          <Aviso />
          <Reanimar><BotonWhatsapp /></Reanimar>
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
