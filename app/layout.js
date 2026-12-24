import '@fontsource/passion-one/700.css';
import '@fontsource-variable/familjen-grotesk';
import './globals.css';

export const metadata = {
  metadataBase: new URL('https://anudeepb.tech'),
  title: 'Actually Open: is it open on Christmas Day?',
  description: 'A voice agent phones a place and asks if it is open on Christmas Day. In this demo you pick up the phone.',
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
