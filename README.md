# Bharatiya Trustful Sansthan

React (Vite + React Router) frontend backed by Django REST Framework and Razorpay.

## Local Setup

### 1. Backend (Django + Razorpay)

```bash
cd backend
cp .env.example .env
# Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in backend/.env
.venv/bin/python manage.py migrate
.venv/bin/python manage.py createsuperuser
.venv/bin/python manage.py runserver
```

### 2. Frontend (React + Vite)

```bash
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api/*`, `/django-admin/*`, and `/static/*` to Django at `http://127.0.0.1:8000`.

### Private Admin URLs (not linked in public navigation)
- Founders' Portal (OpenPGP messages & donations): `http://localhost:5173/admin`
- Django Admin: `http://localhost:5173/django-admin/`
