import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: 'museaura: Truth over trend.',
  description: 'museaura is skincare built on clearer understanding: ingredient transparency, realistic expectations and thoughtful formulation.',
  openGraph: { type: 'website', title: 'museaura: truth over trends in skincare', description: 'Skincare built on ingredient transparency and realistic expectations.', images: ['/share.jpg'] },
  twitter: { card: 'summary_large_image' },
  icons: { icon: '/favicon.svg' },
};
export const viewport: Viewport = { themeColor: '#f8f5ef', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

// the page's own scripts (they set classes on <html>, so hydration warnings are silenced there)
const MODULES = ['assets/system.js', 'assets/motion/motion.js', 'assets/layout/layout.js', 'fluid.js', 'gel.js', 'journey.js', 'story.js', 'motes.js', 'eye.js', 'touch.js', 'smoke.js', 'award.js', 'live.js', 'smooth.js'];
const STYLES = ['assets/system.css', 'assets/motion/motion.css', 'assets/layout/layout.css', 'inline.css'];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="product" data-radius="round" data-buttons="pill" data-motion suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500&family=EB+Garamond:wght@400;500&family=Instrument+Sans:wdth,wght@75..100,400..600&display=swap" rel="stylesheet" />
        {STYLES.map(h => <link key={h} rel="stylesheet" href={`/${h}`} />)}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('m-enter');setTimeout(()=>document.documentElement.classList.add('m-enter-done'),700)" }} />
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('mo-js');setTimeout(()=>document.documentElement.classList.add('mo-safe'),2500)" }} />
        <link rel="stylesheet" href="/v5.css" />
      </head>
      <body suppressHydrationWarning>
        {children}
        {MODULES.map(s => <script key={s} type="module" src={`/${s}`} />)}
        <script src="/silver.js" />
      </body>
    </html>
  );
}
