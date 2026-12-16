# HungryHub

HungryHub is a recipe discovery platform for finding, sharing, and creating recipes with help from an AI chef.

## Screenshots

### Home

![HungryHub home page](docs/screenshots/home.png)

### Recipe discovery

![HungryHub recipe discovery page](docs/screenshots/recipes.png)

### AI Chef

![HungryHub AI Chef page](docs/screenshots/ai-chef.png)

## Features

- Browse and search community recipes
- Create, edit, and share recipes with images
- Like recipes and manage a personal profile
- Generate recipe ideas from available ingredients with AI
- Nutrition-focused recipe views
- Admin tools for managing recipe content

## Tech Stack

- Frontend: React, Vite, React Router, Axios, GSAP
- Backend: Node.js, Express, MongoDB, Mongoose
- Image uploads: ImageKit
- AI recipe generation: Google Gemini

## Run Locally

### Backend

```bash
cd backend
npm install
npm start
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Deployment configuration

Use Node.js 20.19.0 or newer for the backend.

Set these backend environment variables in the hosting provider (do not commit secrets):

- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: long, random secret used to sign login tokens.
- `CORS_ORIGIN`: comma-separated allowed frontend origins, for example `https://hungryhub.example.com`.
- `PUBLIC_API_URL`: optional public backend origin used when saving uploaded image URLs. Render's `RENDER_EXTERNAL_URL` is used automatically if this is unset.
- `GEMINI_API_KEY`: optional; AI recipe suggestions return `503` until configured.
- `PORT`: optional; supplied by most hosting providers.

The production frontend API URL is set in `frontend/.env.production`; update it when the backend URL changes. It must include the `/api` path. You can also override it with the `VITE_API_URL` environment variable in Vercel. The frontend uses `/api` on the same origin during local development.

The backend exposes `/health` for deployment health checks. If `CORS_ORIGIN` is unset, the backend allows local development and the deployed `https://hungry-hub-two.vercel.app` frontend. Set `CORS_ORIGIN` to the exact frontend origin(s) when using a different Vercel or custom domain. Images are stored on the backend filesystem; deployments with ephemeral storage should mount persistent storage or configure external image storage before relying on uploaded images.

To insert the 10 sample Indian dairy recipes into the production database, open the Render shell for `hungry-hub-m4ft` after deploying and run `npm run seed:demo` from the backend root directory. This insert-only command creates five non-login demo authors, assigns two recipes to each, and is safe to rerun. Do not use `node seed.js` for this: that development seed script deletes existing users and recipes.
