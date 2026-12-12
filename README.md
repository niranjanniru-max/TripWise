# TripWise AI - Smart Student Travel Planner

TripWise is a premium AI-powered travel planning application designed to help students and budget-conscious travelers design perfect adventures. It transforms high-level goals into detailed, dependency-aware itineraries with interactive maps and full PDF export capabilities.

**Live Demo:** [https://trip-wise-vert.vercel.app/](https://trip-wise-vert.vercel.app/)

## 🚀 Key Features

- **30-Day Itinerary Support**: Unlike standard planners, TripWise uses a dynamic chunking engine to generate detailed plans for trips up to a full month.
- **Tabbed Navigation**: A sleek, focused UI that replaces endless scrolling with optimized daily views.
- **High-Performance PDF Export**: Export your entire multi-day trip into a polished PDF document for offline access.
- **Interactive Visual Routes**: Powered by Leaflet and OpenStreetMap, every activity is geocoded and pinned on an interactive map.
- **Survival Budget Guardrails**: Built-in mathematical validation ensures travel plans never drop below a "survival baseline" of $10/day per person.
- **Dynamic Budgeting**: Funds are intelligently distributed across the entire trip to prevent budget exhaustion in the final days.

## 🛠️ Technical Challenges & Solutions

### 1. The "OKLAB" PDF Crash

**Problem**: Modern Tailwind v4 styling uses sophisticated color spaces (OKLAB/OKLCH) that caused standard `html2canvas` builds to crash during PDF generation.
**Solution**: We migrated to `html2canvas-pro`, a specialized fork that correctly parses high-resolution color functions, and implemented an absolute off-screen capture wrapper for perfect rendering.

### 2. API Token Limit Constraints

**Problem**: Generating 30-day itineraries in a single call often exceeded LLM token limits and resulted in truncated or shallow responses.
**Solution**: We implemented a **Windowed Output Loop** on the frontend. TripWise now sequentially requests 5-day "chunks" from the AI, intelligently merging them while subtracting costs from a rolling budget ledger.

### 3. Layout Containment Issues

**Problem**: Complex modal layouts (like the Developer Profile) were being clipped by parent overflow containers or pinning to the top of the viewport incorrectly.
**Solution**: Refactored critical UI components to use **React Portals**, detaching them from the local DOM tree and attaching them directly to the document body for robust, layout-independent positioning.

## 📦 Tech Stack

- **Frontend**: Next.js 16 (App Router), Tailwind CSS v4, Lucide Icons
- **Backend**: Next.js API Routes (Serverless)
- **AI Engine**: Groq (Llama 3.3 70B) & Together AI (Llama 3.1 8B)
- **Mapping**: Leaflet.js & OpenStreetMap
- **PDF Generation**: html2canvas-pro & jsPDF

## 👨‍💻 Developer

**K. Niranjan Varma**
_Machine Learning Engineer | Python Developer_

---

_Built with passion for students who love to explore._

## ▶️ Running locally

```bash
npm install          # first time only
npm run dev          # http://localhost:3000
```

Add an AI key either in the app (**Settings** → Groq / Together AI key) or in a `.env.local` file:

```
GROQ_API_KEY=gsk_your_key_here
# TOGETHER_API_KEY=your_key_here   (optional fallback)
```

Restart the dev server after editing `.env.local`. If the UI looks stale after pulling changes,
delete the `.next` folder and start again.

## 🩹 Troubleshooting

- **Map shows only a vertical line** – the map's parent element must be a normal block with an explicit
  height (not a `flex items-center justify-center` container). Fixed in `app/page.js`.
- **Pins missing / "Map data unavailable"** – Nominatim allows 1 request/second, so pins appear one by one;
  press *Retry map lookup* if you were offline.
- **"API key was rejected"** – check the provider selected in Settings matches the key (Groq keys start with `gsk_`).
