/**
 * Icon Generation Script for Fox Fuel Diagnostics
 *
 * This script helps generate icons for the application.
 * Run with: node scripts/generate-icons.js
 *
 * For Windows ICO files, you can use online converters:
 * - https://convertico.com/
 * - https://icoconvert.com/
 *
 * Or install icon generation tools:
 * - npm install -g png-to-ico
 * - npm install -g sharp-cli
 */

const fs = require('fs');
const path = require('path');

// SVG icon template
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256">
  <rect width="256" height="256" fill="#1a1a1a" rx="32"/>
  <path d="M128 40
           L168 75 L195 50 L185 95
           L210 110 L185 125
           L200 180 L155 150
           L128 190
           L101 150 L56 180
           L71 125 L46 110
           L71 95 L61 50 L88 75
           Z"
        fill="#FFD700"/>
  <circle cx="105" cy="110" r="12" fill="#1a1a1a"/>
  <circle cx="151" cy="110" r="12" fill="#1a1a1a"/>
  <path d="M118 140 L128 155 L138 140" stroke="#1a1a1a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="128" cy="215" r="18" fill="#FFD700" stroke="#1a1a1a" stroke-width="3"/>
  <text x="128" y="222" text-anchor="middle" font-family="Arial" font-size="16" font-weight="bold" fill="#1a1a1a">F</text>
</svg>`;

// Ensure directories exist
const dirs = [
  path.join(__dirname, '..', 'public'),
  path.join(__dirname, '..', 'src', 'renderer', 'assets', 'images', 'icons')
];

dirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
});

// Write SVG files
const svgPaths = [
  path.join(__dirname, '..', 'public', 'icon.svg'),
  path.join(__dirname, '..', 'src', 'renderer', 'assets', 'images', 'icons', 'icon.svg')
];

svgPaths.forEach(svgPath => {
  fs.writeFileSync(svgPath, iconSvg);
  console.log(`Created SVG: ${svgPath}`);
});

console.log(`
Icon Generation Complete!

To create the Windows ICO file:

1. Online conversion (recommended):
   - Go to https://convertico.com/
   - Upload the SVG file from: public/icon.svg
   - Download the ICO file
   - Save it as: public/icon.ico

2. Using command line tools:
   - Install: npm install -g png-to-ico
   - First convert SVG to PNG (256x256)
   - Then run: png-to-ico public/icon.png > public/icon.ico

The ICO file should include these sizes:
- 16x16 (taskbar)
- 32x32 (desktop)
- 48x48 (explorer)
- 256x256 (high-res)
`);
