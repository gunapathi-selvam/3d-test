import './globals.css';

export const metadata = {
  title: 'Drive Folio — 3D Interactive Portfolio',
  description: 'A 3D interactive portfolio you can drive around. Built with Next.js + React Three Fiber. Inspired by bruno-simon.com.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
