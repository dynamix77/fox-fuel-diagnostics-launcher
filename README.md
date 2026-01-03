# 🦊 Fox Fuel Diagnostics Launcher

Professional Windows Desktop Application for Fox Fuel Fleet Diagnostics System.

**Repository**: https://github.com/dynamix77/fox-fuel-diagnostics-launcher
**Fleet System**: https://github.com/dynamix77/fleet-operations-system
**Version**: 1.0.0
**Status**: Production Ready

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Installation](#installation)
4. [Configuration](#configuration)
5. [Using the Launcher](#using-the-launcher)
6. [Troubleshooting](#troubleshooting)
7. [Deployment](#deployment)
8. [Requirements](#requirements)

---

## 🎯 Overview

This Electron-based desktop application serves as the **main entry point** for Fox Fuel's fleet management system. It provides:

- **One-Click Launch**: Start the entire fleet diagnostics system
- **System Status Dashboard**: Real-time monitoring of all services
- **Auto-Ingest**: Automatic PDF detection and upload from `C:\FoxFuel\scans\`
- **3-Step Scan Workflow**: Guided process for JPRO vehicle scanning
- **Windows Integration**: System tray, toast notifications, dark theme
- **Report Export**: CSV and PDF export for fleet data

### What It Does

1. **Starts Backend Server** (port 3000) - Node.js/Express API
2. **Starts Frontend Dashboard** (port 5174) - React/Vite app
3. **Monitors Scans Folder** - Auto-uploads new PDFs
4. **Provides Quick Actions** - Scan, Dashboard, Reports, Jobs, Logs
5. **System Tray Integration** - Minimize to tray, notifications

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    FOX FUEL DIAGNOSTICS LAUNCHER                │
│                        (Electron Desktop App)                   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   System    │  │   Quick     │  │    Fleet Status         │  │
│  │   Status    │  │   Actions   │  │    Dashboard            │  │
│  │             │  │             │  │                         │  │
│  │ ● Backend   │  │ [Scan]      │  │  Health Score: 87%      │  │
│  │ ● Frontend  │  │ [Dashboard] │  │  Critical Issues: 2     │  │
│  │ ● Database  │  │ [Upload]    │  │  Vehicles at Risk: 1    │  │
│  │ ● Scheduler │  │ [Reports]   │  │  Maintenance Due: 3     │  │
│  │ ● Claude AI │  │ [Jobs]      │  │  Active Predictions: 12 │  │
│  │             │  │ [Logs]      │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                         MAIN PROCESS                            │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ src/main.js                                              │   │
│  │ - Window management (BrowserWindow)                      │   │
│  │ - IPC handlers (ipcMain.handle)                          │   │
│  │ - Service initialization                                 │   │
│  │ - Graceful shutdown                                      │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              │                                  │
│              ┌───────────────┼───────────────┐                  │
│              ▼               ▼               ▼                  │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐        │
│  │ProcessManager │  │ FileWatcher   │  │  SystemTray   │        │
│  │               │  │               │  │               │        │
│  │Start/stop    │  │Monitor scans/ │  │Tray icon     │        │
│  │backend &     │  │folder for new │  │Right-click   │        │
│  │frontend      │  │PDFs           │  │menu          │        │
│  └───────────────┘  └───────────────┘  └───────────────┘        │
│              │               │               │                  │
│              ▼               ▼               ▼                  │
│  ┌───────────────┐  ┌───────────────┐  ┌───────────────┐        │
│  │  ApiClient    │  │ Notifications │  │   Dialog      │        │
│  │               │  │               │  │               │        │
│  │HTTP calls to │  │Windows toast  │  │File picker   │        │
│  │backend API   │  │notifications  │  │Save dialog   │        │
│  └───────────────┘  └───────────────┘  └───────────────┘        │
│                                                                 │
├─────────────────────────────────────────────────────────────────┤
│                        PRELOAD BRIDGE                           │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ src/preload.js                                           │   │
│  │                                                          │   │
│  │ contextBridge.exposeInMainWorld('foxFuel', {             │   │
│  │   getSystemStatus(),  // Backend, Frontend, DB status    │   │
│  │   getFleetData(),     // Vehicles, alerts, predictions   │   │
│  │   uploadScan(),       // Upload PDF to backend           │   │
│  │   openJpro(),         // Launch JPRO diagnostic          │   │
│  │   openDashboard(),    // Open React dashboard            │   │
│  │   runJob(),           // Trigger scheduled job           │   │
│  │   getJobs(),          // List all scheduled jobs         │   │
│  │   getSystemLogs(),    // Fetch backend logs              │   │
│  │   exportReport(),     // Export CSV/PDF                  │   │
│  │   ...                                                    │   │
│  │ })                                                       │   │
│  └──────────────────────────────────────────────────────────┘   │
│                              │                                  │
│                              ▼                                  │
├─────────────────────────────────────────────────────────────────┤
│                       RENDERER PROCESS                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │ src/renderer/                                            │   │
│  │                                                          │   │
│  │ pages/                    assets/                        │   │
│  │ ├── home.html             ├── css/styles.css             │   │
│  │ ├── scan-workflow.html    └── js/                        │   │
│  │ ├── dashboard.html            ├── app.js                 │   │
│  │ ├── reports.html              ├── scan-workflow.js       │   │
│  │ ├── jobs.html                 ├── dashboard.js           │   │
│  │ └── logs.html                 ├── reports.js             │   │
│  │                               ├── jobs.js                │   │
│  │                               └── logs.js                │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │ HTTP API Calls
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│              FLEET OPERATIONS SYSTEM (Backend)                  │
│                  http://localhost:3000                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │  REST API   │  │  Scheduler  │  │      Claude AI          │  │
│  │             │  │             │  │                         │  │
│  │ /vehicles   │  │ 6:00 AM    │  │ Scan Analysis           │  │
│  │ /scans      │  │ Health     │  │ Fault Code Lookup       │  │
│  │ /alerts     │  │ Scores     │  │ Recommendations         │  │
│  │ /predictions│  │             │  │ Cost Estimates          │  │
│  │ /jobs       │  │ 6:30 AM    │  │                         │  │
│  │ /health     │  │ Predictions │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
│         │                                    │                  │
│         ▼                                    ▼                  │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    SQLite Database                        │  │
│  │                                                           │  │
│  │  vehicles │ scans │ fault_codes │ predictions │ alerts   │  │
│  │  health_scores │ maintenance_schedules │ replacements    │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │ Embedded WebView
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│               FLEET OPERATIONS SYSTEM (Frontend)                │
│                   http://localhost:5174                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  React + Vite + TypeScript + Tailwind CSS + shadcn/ui           │
│                                                                 │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Owner     │  │   Driver    │  │      Operations         │  │
│  │  Dashboard  │  │  Dashboard  │  │      Dashboard          │  │
│  │             │  │             │  │                         │  │
│  │ Fleet health│  │ My vehicles │  │ All vehicles            │  │
│  │ Cost summary│  │ Today's     │  │ Maintenance queue       │  │
│  │ Predictions │  │ assignments │  │ Work orders             │  │
│  │ Alerts      │  │ Alerts      │  │ Scheduling              │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### File Structure

```
C:\FoxFuel\fox-fuel-diagnostics-launcher\
├── src/
│   ├── main.js                 # Electron main process
│   ├── preload.js              # IPC bridge (contextBridge)
│   ├── utils/
│   │   ├── api-client.js       # HTTP client for backend API
│   │   ├── file-watcher.js     # Chokidar folder monitoring
│   │   ├── process-manager.js  # Start/stop backend & frontend
│   │   ├── system-tray.js      # Windows tray icon & menu
│   │   └── notifications.js    # Windows toast notifications
│   └── renderer/
│       ├── pages/
│       │   ├── home.html           # Main dashboard
│       │   ├── scan-workflow.html  # 3-step scan process
│       │   ├── dashboard.html      # Embedded React dashboard
│       │   ├── reports.html        # Export reports
│       │   ├── jobs.html           # Scheduled jobs management
│       │   └── logs.html           # System logs viewer
│       └── assets/
│           ├── css/styles.css      # Dark theme styling
│           ├── js/                 # Page-specific JavaScript
│           └── images/             # Icons and logos
├── public/
│   ├── icon.ico                # Windows taskbar icon
│   └── icon.svg                # Source icon
├── build/
│   └── installer.js            # NSIS installer config
├── scripts/
│   └── generate-icons.js       # Icon generation helper
├── package.json                # Dependencies & build config
├── .env                        # Configuration
└── README.md                   # This file
```

---

## 🚀 Installation

### Prerequisites

1. **Node.js 20+** - https://nodejs.org/
2. **Fleet Operations System** - Must be installed at `C:\FoxFuel\fleet-operations-system_ai`
3. **SQLite** - Database (included with fleet system)

### Quick Start

```powershell
# 1. Clone the repository
cd C:\FoxFuel
git clone https://github.com/dynamix77/fox-fuel-diagnostics-launcher.git

# 2. Install dependencies
cd fox-fuel-diagnostics-launcher
npm install

# 3. Create .env file (copy from example)
copy .env.example .env

# 4. Start the launcher
npm start

# 5. (Optional) Development mode with DevTools
npm run dev
```

### First Run Checklist

- [ ] Fleet Operations System is at `C:\FoxFuel\fleet-operations-system_ai`
- [ ] Database has been initialized (`npm run dev:setup` in fleet system)
- [ ] Scans folder exists: `C:\FoxFuel\scans\`
- [ ] Backups folder exists: `C:\FoxFuel\backups\`

---

## ⚙️ Configuration

### Environment Variables (.env)

```env
# Backend API
BACKEND_URL=http://localhost:3000
BACKEND_PORT=3000

# Frontend Dashboard
FRONTEND_URL=http://localhost:5174
FRONTEND_PORT=5174

# Fleet Operations System Path
FLEET_SYSTEM_PATH=C:\FoxFuel\fleet-operations-system_ai

# Scan Folders
SCANS_FOLDER=C:\FoxFuel\scans
BACKUPS_FOLDER=C:\FoxFuel\backups

# JPRO Path (optional)
JPRO_PATH=C:\Program Files\JPRO\JPRO.exe

# Auto-ingest (watch scans folder)
AUTO_INGEST_ENABLED=true

# Window behavior
START_MINIMIZED=false
MINIMIZE_TO_TRAY=true
```

### Folder Setup

```powershell
# Create required folders
mkdir C:\FoxFuel\scans
mkdir C:\FoxFuel\backups

# Set permissions (optional, for shared access)
icacls C:\FoxFuel\scans /grant Users:F
icacls C:\FoxFuel\backups /grant Users:F
```

---

## 🎮 Using the Launcher

### Main Actions

**[Scan Vehicle]**
- Opens JPRO diagnostic software
- Minimizes launcher
- Waits for scan completion
- Auto-detects PDF in scans/ folder
- Uploads automatically

**[View Dashboard]**
- Shows embedded React dashboard
- Fleet health overview (9 vehicles)
- Real-time alerts & predictions
- Maintenance calendar
- Vehicle details & history

**[Upload Scan]**
- Manually select PDF from C:\FoxFuel\scans\
- Upload to backend
- Useful if auto-ingest misses a file

**[View Reports]**
- Export fleet health (CSV/PDF)
- Export maintenance schedule
- Export vehicle history
- Export alerts & predictions

**[Manage Jobs]**
- View 6 scheduled jobs:
  - Calculate Health Scores (6:00 AM)
  - Generate Predictions (6:30 AM)
  - Generate Maintenance Schedule (7:00 AM)
  - Evaluate Replacements (7:30 AM)
  - Check Critical Alerts (8:00 AM)
  - Generate Weekly Report (9:00 AM Monday)
- Run any job immediately
- Enable/disable jobs

**[System Logs]**
- View backend logs
- Filter by level (All, Errors, Warnings, Info)
- Search logs
- Export logs for debugging

### System Tray

Right-click taskbar icon 🚀 Fox Fuel:
- Open Dashboard
- Scan Vehicle
- View Alerts (with count)
- System Status
- Show Window
- Exit

---

## 🔧 Troubleshooting

### Electron Window Won't Open

```bash
# Check if backend is running
netstat -ano | findstr :3000

# Check if frontend is running
netstat -ano | findstr :5174

# If ports are stuck, restart:
npm start
```

### Malwarebytes Flags electron.exe

This is a **false positive**. Electron is commonly flagged by antivirus software.

**Fix:**
1. Malwarebytes → Detection History → Quarantined Items
2. Restore the flagged item
3. Settings → Exclusions → Add: `C:\FoxFuel\`
4. Restart launcher

### File Watcher Not Detecting Scans

```powershell
# Verify folder exists
dir C:\FoxFuel\scans\

# If not, create it
mkdir C:\FoxFuel\scans\

# Restart launcher
npm start
```

### Backend Won't Start

```powershell
cd C:\FoxFuel\fleet-operations-system_ai

# Check if port 3000 is in use
netstat -ano | findstr :3000

# If in use, kill process (replace PID with actual number)
taskkill /PID [PID] /F

# Try starting manually
npm start
```

---

## 🚀 Deployment (Windows Installer)

### Build Windows Installer

```powershell
cd C:\FoxFuel\fox-fuel-diagnostics-launcher

# Build NSIS installer
npm run build:win

# Build portable version
npm run build:win:portable
```

### Output Files

- `dist/FoxFuelDiagnosticsSetup-1.0.0.exe` - NSIS installer
- `dist/FoxFuelDiagnostics-Portable-1.0.0.exe` - Portable version

### Installer Features

- Install to: `C:\Program Files\Fox Fuel Diagnostics\`
- Create desktop shortcut
- Create Start Menu shortcut
- Allow custom installation directory
- Allow uninstall via Control Panel

---

## 📋 Requirements

### System Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| OS | Windows 10 | Windows 11 |
| CPU | Intel/AMD x64 | Intel i5+ / AMD Ryzen 5+ |
| RAM | 8GB | 16GB |
| Disk | 2GB free | 5GB free |
| Network | Ethernet/WiFi | Ethernet |

### Software Requirements

- **Node.js**: v20.0.0+ (https://nodejs.org/)
- **npm**: 10.0.0+ (comes with Node.js)
- **Git**: Optional (https://git-scm.com/)

### Hardware for Scanning (Optional)

- **ANCEL HD120**: OBD-II/J1939 scanner
- **Nexiq USB-Link 3**: Wireless diagnostic adapter
- **JPRO Professional**: Diagnostic software

---

## 📚 Documentation

- **Fleet Operations System**: https://github.com/dynamix77/fleet-operations-system
- **Electron Documentation**: https://www.electronjs.org/docs
- **Node.js Documentation**: https://nodejs.org/en/docs/

---

## 📝 License

Proprietary - Fox Fuel Co. - All rights reserved

---

## 👨‍💼 Author

**Jonathan Fox**
Fox Fuel Co. - Regional Fuel Distribution
Pennsylvania & New Jersey

---

**Last Updated**: January 3, 2026
**Launcher Version**: 1.0.0
**Status**: Production Ready

---

Built with Electron | Designed for Windows | Powered by Claude AI
