<div align="center">

# ⚡ MSEDCL Bulk Messaging System

### Automated bulk WhatsApp/SMS notifications for electricity billing

[![Wasp](https://img.shields.io/badge/Wasp-BF9B6F?style=for-the-badge&logoColor=white)](https://wasp-lang.dev)
[![React](https://img.shields.io/badge/React-20232a?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)](https://postgresql.org)
[![Docker](https://img.shields.io/badge/Docker-0db7ed?style=for-the-badge&logo=docker&logoColor=white)](https://docker.com)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)

</div>

---

## 🎯 Overview

A full-stack bulk messaging platform built for **MSEDCL** (Maharashtra State Electricity Distribution Company Limited) to automate customer notifications for electricity bills, payment reminders, and outage alerts. Supports **CSV bulk import**, **templated messaging**, and **delivery tracking** — all from a clean admin dashboard.

---

## ✨ Features

- 📤 **Bulk Messaging** — Send thousands of messages from a single CSV upload
- 📊 **CSV Import** — Upload customer data with bill amounts, due dates & contact info
- 📝 **Message Templates** — Dynamic templates with variable substitution (`{{name}}`, `{{amount}}`, `{{due_date}}`)
- 📈 **Delivery Dashboard** — Real-time tracking of sent, delivered, and failed messages
- 🔐 **Admin Auth** — Secure login via Wasp built-in auth
- 🐳 **Docker Support** — One-command deployment with `docker-compose`
- 🗄️ **Message History** — Full audit log of all sent notifications

---

## 🛠️ Tech Stack

| Layer | Technology |
|:---|:---|
| **Framework** | Wasp (React + Node.js + Prisma) |
| **Frontend** | React, Tailwind CSS, Vite |
| **Database** | PostgreSQL + Prisma ORM |
| **Auth** | Wasp built-in auth |
| **Containerization** | Docker + Docker Compose |
| **Data Import** | CSV parsing & bulk processing |

---

## 🚀 Quick Start

### Option A — Docker (Recommended)

```bash
# Clone
git clone https://github.com/deshmukh-anurag/MSEDCL-Bulk-Messaging.git
cd MSEDCL-Bulk-Messaging

# Configure
cp .env.example .env
# Edit .env with your credentials

# Build & run
./build-docker.sh
docker-compose up
```

### Option B — Local Dev

```bash
# Install Wasp
curl -sSL https://get.wasp.sh/installer.sh | sh

# Install dependencies
npm install

# Migrate DB & start
wasp db migrate-dev
wasp start
```

App: `http://localhost:3000`

---

## 📋 CSV Format

Upload customer data as a CSV file with this structure:

```csv
consumer_id,name,phone,bill_amount,due_date,units_consumed
123456,Rajesh Sharma,9876543210,1250.00,2024-02-15,320
789012,Priya Patel,8765432109,890.50,2024-02-15,215
```

---

## 🔑 Environment Variables

```env
DATABASE_URL=postgresql://user:pass@localhost:5432/msedcl
WASP_WEB_CLIENT_URL=http://localhost:3000
JWT_SECRET=your_jwt_secret
```

---

## 📁 Project Structure

```
MSEDCL-Bulk-Messaging/
├── src/
│   ├── messaging/          # Bulk send logic & queue
│   ├── dashboard/          # Admin dashboard UI
│   ├── imports/            # CSV parser & validator
│   └── auth/               # Login pages
├── scripts/                # Utility scripts
├── schema.prisma           # DB schema
├── main.wasp               # App config
├── docker-compose.yml      # Container setup
├── build-docker.sh         # Docker build script
└── sample-bill-data.csv    # Sample data for testing
```

---

## 👨‍💻 Author

**Anurag Divakar Deshmukh** — AI Engineer & Full Stack Developer

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=flat-square&logo=linkedin&logoColor=white)](https://linkedin.com/in/anurag-deshmukh-aa23822a5)
[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/deshmukh-anurag)
[![Email](https://img.shields.io/badge/Email-D14836?style=flat-square&logo=gmail&logoColor=white)](mailto:anuragdeshmukh61@gmail.com)

---

<div align="center"><i>⭐ Star this repo if you find it useful!</i></div>
