import './globals.css';

export const metadata = {
  title: 'TripWise — AI Travel Planner for Students',
  description: 'Plan your dream student trip on a budget with AI-powered itineraries, interactive maps, and downloadable PDFs.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-fog">
        {children}
      </body>
    </html>
  );
}
