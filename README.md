# 🌿 AgriSphere — Full-Stack Farm Management Platform

AgriSphere is a production-ready web application designed for mixed farming operations. It helps farm owners manage every aspect of their business—from crop planning and livestock health to labour attendance, finance tracking, and selling produce directly to buyers.

---

## ✨ Features
- 🌾 **Crop Planning:** Track sowing, harvest dates, and yield records.
- 🐄 **Livestock Management:** Monitor animal health and production records.
- 👷 **Workforce:** Manage labour attendance and automated wage calculation.
- 💰 **Finance:** Income & expense tracking with visual analytics.
- 🛒 **Marketplace:** Direct-to-buyer platform for selling produce.
- 🌦️ **Weather:** 7-day forecast integration via Open-Meteo.
- 🤖 **AI Advisor:** Smart farming insights powered by Claude AI.
- 🔐 **Role-Based Access:** Specific interfaces for Owners, Workers, Buyers, and Advisors.

---

## 🏗 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, React Router 6, Recharts, Lucide |
| **Backend** | Node.js, Express 4 |
| **Database** | PostgreSQL 15 |
| **Auth** | JWT (Role-based: owner / worker / buyer / advisor) |
| **Deploy** | Docker + Docker Compose + Nginx |

---

## 🚀 Quick Start

### Option A — Docker (Recommended)
```bash
# 1. Clone and enter the project
cd agrisphere

# 2. Copy env file and set secrets
cp backend/.env.example backend/.env
# Edit backend/.env and set DB_PASSWORD, JWT_SECRET

# 3. Start everything
docker-compose up --build

# 4. Run database migrations (first time only)
docker exec agrisphere_api node src/utils/migrate.js

# App is now running:
# Frontend: http://localhost:3000 | Backend API: http://localhost:5000
