import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Source_Code_Pro } from 'next/font/google';
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from '@/lib/seo';
import './globals.css';

const sourceCodePro = Source_Code_Pro({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-source-code-pro',
});

export const viewport: Viewport = {
  themeColor: '#1a2332',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  applicationName: 'Codeswot',
  authors: [{ name: 'Mubarak Saeed Ibrahim', url: SITE_URL }],
  creator: 'Mubarak Saeed Ibrahim',
  publisher: 'Mubarak Saeed Ibrahim',
  keywords: [
    'Mubarak Ibrahim',
    'Mubarak Saeed',
    'Mubarak Saeed Ibrahim',
    'Codeswot',
    'Senior Fullstack Engineer',
    'CTO',
    'Flutter Developer',
    'Next.js Developer',
    'Node.js Developer',
    'TypeScript',
    'PostgreSQL',
    'PocketBase',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'profile',
    firstName: 'Mubarak',
    lastName: 'Ibrahim',
    username: 'codeswot',
    url: SITE_URL,
    siteName: 'Codeswot — Mubarak Saeed Ibrahim',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: 'en_US',
    images: [
      {
        url: '/mubarak.jpg',
        width: 1200,
        height: 630,
        alt: 'Mubarak Saeed Ibrahim (Codeswot)',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@codeswot',
    creator: '@codeswot',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/mubarak.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png' }],
    other: [
      { rel: 'android-chrome-192x192', url: '/android-chrome-192x192.png' },
      { rel: 'android-chrome-512x512', url: '/android-chrome-512x512.png' },
    ],
  },
  manifest: '/site.webmanifest',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={sourceCodePro.variable}>
      <body>{children}</body>
    </html>
  );
}
