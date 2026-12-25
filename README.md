# 🎓 Kalasalingam Smart AI Campus Portal (CSP)

An intelligent, full-stack campus management portal and AI assistant designed for **Kalasalingam Academy of Research and Education (KARE)**. 

Powered by **React 19**, **Vite**, **FastAPI**, and the **Google Antigravity SDK** with **Gemini**.

---

## 🌟 Key Features

### 🏛️ Campus Portal Systems
- **Student Dashboard**: Live CGPA tracking, attendance analytics, upcoming tests, enrolled subjects, and semester progress.
- **Academic Timetable**: Real-time daily class schedules, period timings, room allotments, and faculty details.
- **Assignment Tracker**: Track pending deadlines, submission statuses, priority flags, and grades.
- **Leave Application System**: Digital leave applications (Medical, Academic, Personal) with real-time faculty advisor approval status and remarks.
- **Campus Events & Symposia**: Registration and details for flagship events (TEKCLUSTER, Hackathons, Cultural fests, Sports meet).
- **Faculty & HOD Portals**: Dedicated authentication and portals for advisors and department leadership.

### 🤖 KLU CampusGenie (AI Assistant)
- **Built on Google Antigravity SDK**: Autonomous agent architecture with domain-specific Python function tools.
- **Real-Time Calendar & Schedule Awareness**: Answers inquiries like *"What classes do I have today?"* or *"Give tomorrow's timetable"*.
- **Leave Approval Inquiries**: Instantly checks if faculty approved leave applications and reads advisor remarks.
- **Responsive Floating UI**: Integrated interactive chat drawer with full Markdown table parsing and one-click quick action chips.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite, Lucide Icons, Modern CSS Design System
- **Backend**: Python, FastAPI, Uvicorn
- **AI / Agent Engine**: Google Antigravity SDK (`google-antigravity`), Google Gemini
- **Styling**: Kalasalingam University Brand Design System (Responsive & Mobile-ready)

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- **Node.js** (v18+)
- **Python** (v3.10+)
- **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/app/api-keys)

### 2. Clone the Repository
```bash
git clone https://github.com/PRADHNESH123/Smart-AI-Campus-Portal.git
cd Smart-AI-Campus-Portal
```

### 3. Install Dependencies

#### Frontend:
```bash
npm install
```

#### Backend:
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables
Create a `.env` file in the root directory:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 5. Run the Application

#### Option A: 1-Click Launch (Windows)
Double-click:
```bash
start_portal.bat
```

#### Option B: Manual Startup

**Terminal 1 (Backend Agent Server):**
```bash
python -m uvicorn backend.agent_server:app --host 127.0.0.1 --port 8000
```

**Terminal 2 (Frontend React App):**
```bash
npm run dev
```

Visit the portal at **`http://localhost:3000`** in your browser.

---

## 📂 Project Structure

```
Smart-AI-Campus-Portal/
├── backend/
│   ├── agent_server.py      # FastAPI server & Google Antigravity Agent tools (local dev)
│   └── campus_data.json     # Seed/reference data for local AI agent
├── public/
│   ├── _redirects           # Netlify SPA routing rule
│   ├── kare-crest.png       # Official University Crest
│   ├── kare-logo.jpg
│   └── kare-logo.png
├── src/
│   ├── components/
│   │   ├── common/          # CampusAIAssistant, Header, Sidebar, Toast, UniversityLogo
│   │   ├── events/          # EventDetailsModal
│   │   └── faculty/         # Attendance, CreateAssignment, LeaveApprovals, Timetable
│   ├── context/             # AuthContext, PortalContext (Supabase + Realtime sync)
│   ├── data/                # mockData, hodMockData, kluKnowledgeBase
│   ├── lib/                 # supabase.js, supabaseMappers.js
│   ├── pages/
│   │   ├── auth/            # LandingPage, Student/Faculty/HOD login pages
│   │   ├── student/         # All 13 Student Portal pages
│   │   ├── faculty/         # FacultyDashboardPage
│   │   └── hod/             # HodDashboardPage
│   ├── utils/               # audience.js (role & student year filtering helpers)
│   ├── App.jsx              # Application layout & route switcher
│   ├── index.css            # Brand design system styles
│   ├── main.jsx             # React root entry point
│   └── router.jsx           # Hash-based client router
├── .env.example             # Sample frontend/backend env vars
├── netlify.toml             # Netlify build & redirect config
├── start_portal.bat         # 1-click launch script (Windows)
├── requirements.txt         # Python dependencies
├── package.json             # Node dependencies
└── vite.config.js           # Vite configuration with API reverse proxy
```

---

## 📜 License
This project is developed for educational and campus management purposes at Kalasalingam Academy of Research and Education.
