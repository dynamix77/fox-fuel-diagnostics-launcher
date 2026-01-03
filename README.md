# Fox Fuel Diagnostics Launcher

Professional Windows Desktop Application for Fox Fuel Fleet Diagnostics System.

## Overview

This Electron-based desktop application serves as the main entry point for Fox Fuel's fleet management system. Users see a professional dashboard with system status, quick actions, and fleet overview - all without needing to use PowerShell or understand backend/frontend concepts.

## Features

- **One-Click Launch**: Start the entire fleet diagnostics system with a single click
- **System Status Dashboard**: Real-time monitoring of backend, frontend, and database services
- **Quick Actions**: Scan vehicles, view dashboard, upload scans, manage jobs
- **Auto-Ingest**: Automatic PDF detection and upload from `C:\FoxFuel\scans\`
- **3-Step Scan Workflow**: Guided process for scanning vehicles with JPRO integration
- **Windows Integration**: System tray, notifications, and professional dark theme
- **Report Export**: CSV and PDF export for fleet reports, alerts, and maintenance schedules

## Prerequisites

Before running the launcher, ensure you have:

1. **Node.js 18+** installed
2. **Fleet Operations System** at `C:\FoxFuel\fleet-operations-system_ai`
3. **PostgreSQL** database running
4. **JPRO** diagnostic software (optional, for vehicle scanning)

## Installation

### Development Setup

```bash
# Navigate to the launcher directory
cd C:\FoxFuel\fox-fuel-diagnostics-launcher

# Install dependencies
npm install

# Run in development mode
npm run dev
```

### Build Installer

```bash
# Build Windows installer
npm run build:win

# The installer will be created in the `dist` folder
```

## Project Structure

```
fox-fuel-diagnostics-launcher/
├── src/
│   ├── main.js              # Electron main process
│   ├── preload.js           # IPC bridge to backend
│   ├── utils/
│   │   ├── api-client.js    # API calls to backend
│   │   ├── file-watcher.js  # Folder monitoring for auto-ingest
│   │   ├── system-tray.js   # Windows tray icon
│   │   ├── notifications.js # Windows notifications
│   │   └── process-manager.js # Start/stop backend/frontend
│   └── renderer/
│       ├── pages/           # HTML pages
│       └── assets/          # CSS, JS, images
├── public/
│   └── icon.ico             # Windows taskbar icon
├── build/
│   └── installer.js         # NSIS installer config
├── package.json
└── .env                     # Configuration
```

## Configuration

Edit `.env` file to customize:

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

# JPRO Path
JPRO_PATH=C:\Program Files\JPRO\JPRO.exe
```

## Usage

### Starting the Application

1. Double-click "Fox Fuel Diagnostics" shortcut
2. The launcher will automatically:
   - Start the backend server (port 3000)
   - Start the frontend dashboard (port 5174)
   - Begin monitoring `C:\FoxFuel\scans\` for new PDFs

### Scanning a Vehicle

1. Click **SCAN VEHICLE** button
2. Select the vehicle from the dropdown
3. Complete the pre-scan checklist
4. Click **Open JPRO Now** to launch JPRO
5. Complete the scan in JPRO and save as PDF to `C:\FoxFuel\scans\`
6. The system will automatically upload and analyze the scan
7. View results with health score, predictions, and recommendations

### Auto-Ingest

Any PDF file placed in `C:\FoxFuel\scans\` will be automatically:
1. Detected by the file watcher
2. Uploaded to the backend
3. Analyzed by Claude AI
4. Results displayed in the dashboard
5. Original file moved to `C:\FoxFuel\backups\`

### System Tray

When minimized, the app runs in the Windows system tray:
- Left-click: Show/hide window
- Right-click: Access quick menu
  - Open Dashboard
  - Scan Vehicle
  - View Alerts
  - Exit

## Building the Installer

### Generate Icon

Before building, create the Windows icon:

1. Use the SVG file at `public/icon.svg`
2. Convert to ICO format using a tool like:
   - [ConvertICO](https://convertico.com/)
   - [ICO Convert](https://icoconvert.com/)
3. Save as `public/icon.ico` with sizes: 16x16, 32x32, 48x48, 256x256

### Build Commands

```bash
# Development build (unpacked)
npm run pack

# Production installer
npm run build:win

# Portable version
npm run build:win:portable
```

### Installer Output

The build process creates:
- `dist/FoxFuelDiagnosticsSetup-1.0.0.exe` - NSIS installer
- `dist/FoxFuelDiagnostics-Portable-1.0.0.exe` - Portable version

## Troubleshooting

### Backend won't start
- Ensure PostgreSQL is running
- Check that port 3000 is available
- Verify `FLEET_SYSTEM_PATH` in `.env` is correct

### Frontend won't start
- Ensure port 5174 is available
- Check that Node.js is installed

### JPRO won't open
- Verify `JPRO_PATH` in `.env` is correct
- Ensure JPRO is installed

### File watcher not detecting files
- Ensure `SCANS_FOLDER` exists
- Check that files are PDF format
- Try restarting the application

## License

Copyright © 2026 Fox Fuel. All rights reserved.

---

Built with Electron | Designed for Windows | Powered by Claude AI
