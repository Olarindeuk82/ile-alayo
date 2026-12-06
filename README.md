# Ilé Aláyọ̀

Property rental marketplace for Nigeria. Two projects, each deployed on its own on Vercel:

```
ile-alayo/
├── ile-alayo-api/      Node + Express + MongoDB (like oct_node_26)
└── ile-alayo-client/   React + Vite + Bootstrap (like oct_react_26)
```

## 1. Put it on your PC

Unzip into `Desktop/MERN STACK/ile-alayo/`. Each project has its own `package.json`, `.env`,
`vercel.json` and `node_modules`. Nothing is shared with your oct projects.

## 2. Run the API

```bash
cd ile-alayo-api
npm install
copy .env.example .env      # Windows (Mac/Linux: cp)
# fill in MONGO_URI, JWT_SECRET, CLIENT_URL, APP_MAIL, MAIL_PASS, Cloudinary keys
npm run dev                 # http://localhost:5000
```

Create your admin account once:
```bash
npm run create-admin -- "Ridwan" "Oguntayo" you@email.com "StrongPass123"
```

## 3. Run the React app

```bash
cd ile-alayo-client
npm install
copy .env.example .env      # VITE_BASE_URL=http://localhost:5000/api/v1
npm run dev                 # http://localhost:5173
```

## 4. Deploy (GitHub + Vercel)

1. Push each folder to its own GitHub repo (`ile-alayo-api`, `ile-alayo-client`).
2. Vercel → Add New → Project → import `ile-alayo-api`. Add every variable from its `.env.example`.
   Set `CLIENT_URL` to your client's Vercel address.
3. Import `ile-alayo-client`. Add `VITE_BASE_URL` = your API's Vercel address + `/api/v1`.
4. MongoDB Atlas → Network Access → allow `0.0.0.0/0` (Vercel has no fixed IP).
5. The daily cron (`/api/v1/cron/daily`) runs automatically on the API's production deployment.

## API routes (step 1)

| Method | Route | Who | What |
|---|---|---|---|
| POST | /api/v1/register | anyone | Sign up as renter or landlord, sends confirm-email link |
| POST | /api/v1/login | anyone | Log in, returns token + user |
| GET | /api/v1/me | logged in | Latest user details |
| POST | /api/v1/verify-email | anyone | Confirm email with the code from the link |
| POST | /api/v1/resend-verification | logged in | Send a new confirm-email link |
| POST | /api/v1/forgot-password | anyone | Email a reset link |
| POST | /api/v1/reset-password | anyone | Set a new password with the code from the link |
| POST | /api/v1/onboarding | logged in | Save name, phone and photo; finishes setup |
| POST | /api/v1/pusher/auth | logged in | Lets Pusher check who can listen to which chat |
| GET | /api/v1/cron/daily | Vercel Cron | Expires old listings, sends reminders |

## Build order

1. ✅ Setup, data models, accounts, onboarding, roles, theme and logo
2. Landlord verification (upload documents) + admin approval screen
3. Listings: create/edit with photos and map pin, publish, confirm, expiry
4. Search, filters and the Leaflet map
5. Favourites
6. Chat with Pusher + email alerts
7. Reports + admin moderation
8. Testing, polish, deploy
