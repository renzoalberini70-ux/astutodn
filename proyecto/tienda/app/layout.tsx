import type { Metadata, Viewport } from 'next';
import { Big_Shoulders_Display, Hanken_Grotesk, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import Providers from './providers';
import Header from '@/components/Header';
import BarraAnuncios from '@/components/BarraAnuncios';
import ArribaAlRecargar from '@/components/ArribaAlRecargar';
import BotonWhatsapp from '@/components/BotonWhatsapp';
import Footer from '@/components/Footer';
import CarritoDrawer from '@/components/CarritoDrawer';
import Aviso from '@/components/Aviso';
import VistaRapida from '@/components/VistaRapida';
import Buscador from '@/components/Buscador';

const display = Big_Shoulders_Display({ subsets: ['latin'], weight: ['600', '800', '900'], variable: '--f-display' });
const body = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--f-body' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--f-mono' });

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
          <BarraAnuncios />
          <Header />
          <main>{children}</main>
          <Footer />
          <CarritoDrawer />
          <VistaRapida />
          <Buscador />
          <Aviso />
          <BotonWhatsapp />
        </Providers>
      </body>
    </html>
  );
}
