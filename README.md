# 🧭 TripWise — AI Travel Planner for Students

AI-powered travel itinerary generator built for students on a budget. Enter your destination, budget, and interests — get a day-by-day itinerary with an interactive map, cost breakdowns, and downloadable PDF.

**Completely free. No accounts. No database. No paid APIs.**

---

## ✨ Features

- **AI Itineraries** — powered by Google Gemini (free tier)
- **Interactive Map** — Leaflet + OpenStreetMap with numbered pins for every activity
- **Boarding-Pass Cards** — each day styled like a torn ticket stub
- **Budget Tracking** — per-activity costs in a monospace "ledger" font (IBM Plex Mono)
- **PDF Export** — download your itinerary as a clean PDF, even on mobile
- **API Key Management** — optionally bring your own Gemini key (saved in your browser only)

## 🔑 API Key

TripWise ships with a built-in Gemini API key so the app works **immediately out of the box**. If you hit the daily free quota, you can add your own free key:

1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click **Get API Key** → **Create API key**
3. In TripWise, click **⚙ Settings** (top-right) and paste your key

Your key stays in `localStorage` — it's never sent to any server except Google's Gemini API.

## 🚀 Run Locally

```bash
cd tripwise
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 🌐 Deploy to Vercel

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **Import Project** → select your repo
3. Click **Deploy** — no environment variables needed (the built-in key is hardcoded)

That's it. The app uses `force-dynamic` on the API route, so Vercel won't try to statically cache it.

## 🛠 Tech Stack

| Layer     | Tech                                        |
| --------- | ------------------------------------------- |
| Framework | Next.js 14+ (App Router, JavaScript)        |
| Styling   | Tailwind CSS v4                             |
| AI        | Google Gemini (via `@google/generative-ai`) |
| Map       | Leaflet + react-leaflet + OpenStreetMap     |
| Geocoding | OpenStreetMap Nominatim (free, no key)      |
| PDF       | jspdf + html2canvas (client-side)           |
| Icons     | lucide-react                                |

## 📁 Project Structure

```
tripwise/
├── app/
│   ├── api/generate-itinerary/route.js   # Gemini API route
│   ├── globals.css                        # Tailwind + custom styles
│   ├── layout.js                          # Root layout
│   └── page.js                            # Main page
├── components/
│   ├── ApiKeySettings.js                  # API key localStorage panel
│   ├── ErrorBanner.js                     # Dismissible error messages
│   ├── ItineraryCard.js                   # Boarding-pass day card
│   ├── LeafletMap.js                      # Leaflet map (client-only)
│   ├── MapView.js                         # Dynamic-import wrapper
│   └── TripForm.js                        # Trip input form
└── lib/
    └── geocode.js                         # Nominatim geocoding utility
```

## License

MIT
