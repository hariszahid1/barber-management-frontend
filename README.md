# Barber Appointment Booking & Management System — Frontend

React (Vite) frontend for ClipBook — barber appointment booking and management.

## Stack

- React + Vite
- React Router
- Axios

## Setup (local)

Make sure the backend is running on `http://localhost:5000`.

```bash
# Use Node 20+
npm install
cp .env.example .env
npm run dev
```

App URL: `http://localhost:5173`

## Demo accounts

Password for all seeded accounts: `password123`

| Role | Email |
|---|---|
| Admin | admin@barber.com |
| Customer | customer@barber.com |
| Barber | hassan@barber.com |
| Barber | usman@barber.com |

## Features

- Customer: browse barbers, view availability, book / reschedule / cancel
- Barber: manage profile, services, blocked times, appointments
- Admin: users, barber approval, appointment overview

## Related repository

- Backend: https://github.com/hariszahid1/barber-management-backend
