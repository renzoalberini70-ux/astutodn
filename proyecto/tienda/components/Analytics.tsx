import Script from 'next/script';

/** Google Analytics 4. Se activa solo si NEXT_PUBLIC_GA_ID está cargado en Netlify. */
export default function Analytics() {
  const id = process.env.NEXT_PUBLIC_GA_ID || 'G-NQRS5FYZST';
  if (!id) return null;
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`}
      </Script>
    </>
  );
}
