# QuickRespo

> **Help is closer than you think.**

QuickRespo is a mobile-first web application for students to quickly find essential places near their current location — hospitals, hostels, libraries, mess/canteens, pharmacies, ATMs, stationery/xerox shops, and more.

## Tech Stack

- **Frontend (`quickrespo-frontend`)**: Angular 21 (standalone components), Angular Material, Reactive Forms, HTTP Interceptors, MapLibre GL JS
- **Backend (`quickrespo-backend`)**: Node.js, Express, TypeScript, Mongoose (MongoDB), JWT (in-memory access token + httpOnly refresh cookie), Zod validation, Helmet, CORS, Rate Limiting
- **Places & Geocoding**: Ola Maps API (proxied via backend) with automatic OpenStreetMap Overpass & Nominatim fallback when no Ola Maps key is configured or a category is missing

## Project Structure

```text
QuickRespo/
├── quickrespo-backend/
│   ├── src/
│   │   ├── config/        # env.ts, db.ts
│   │   ├── controllers/   # auth.controller.ts, places.controller.ts
│   │   ├── middleware/    # auth, rateLimit, validate, error
│   │   ├── models/        # User.ts, Otp.ts (TTL), SearchHistory.ts
│   │   ├── routes/        # auth, places, user
│   │   ├── services/      # otp, email, sms, token, olamaps
│   │   └── utils/         # haversine.ts, categoryMap.ts
│   └── .env.example
└── quickrespo-frontend/
    └── src/app/
        ├── core/          # guards, interceptors, models, services
        ├── features/      # auth (register, login, otp-verify), home, places, profile
        └── shared/        # navbar, distance pipe
```

## Setup & Running Locally

### 1. Backend

```bash
cd quickrespo-backend
cp .env.example .env
# Edit .env with your MONGODB_URI and JWT secrets
npm install
npm run dev
```

In development mode (`NODE_ENV=development`), OTPs are logged to the backend console so you can test email and mobile registration/login without paid SMS credits.

### 2. Frontend

```bash
cd quickrespo-frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser.

## Running Tests

```bash
# Backend unit & API tests
cd quickrespo-backend
npm test

# Frontend production build
cd quickrespo-frontend
npm run build
```

## Environment Variables (`quickrespo-backend/.env`)

See [`quickrespo-backend/.env.example`](quickrespo-backend/.env.example) for all supported keys:
- `MONGODB_URI`, `PORT`, `FRONTEND_ORIGIN`
- `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`
- `OLA_MAPS_API_KEY` (optional in dev; falls back to OpenStreetMap Overpass/Nominatim)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
- `SMS_PROVIDER` (`console` | `msg91` | `twilio`) and provider credentials
