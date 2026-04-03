import type { Metadata } from 'next';
import { Noto_Sans_Thai } from 'next/font/google';
import './globals.css';

const notoThai = Noto_Sans_Thai({
  subsets: ['thai', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-thai',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Mawell',
    template: '%s · Mawell',
  },
  description: 'แอปเดียวสำหรับงาน รายรับรายจ่ายส่วนตัว และบริษัท',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${notoThai.variable} ${notoThai.className}`}>
      <body className={`${notoThai.className} font-sans antialiased text-slate-800`}>{children}</body>
    </html>
  );
}
