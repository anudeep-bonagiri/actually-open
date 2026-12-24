import './globals.css';

export const metadata = {
  title: 'Actually Open: San Antonio, Christmas Day',
  description: 'Places in San Antonio that Google lists as open on Christmas Day, checked by one phone call each.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
