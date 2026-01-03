/**
 * Fox Fuel Diagnostics - NSIS Installer Script Configuration
 * Used by electron-builder for Windows installer generation
 */

module.exports = {
  // Installer configuration is defined in package.json under "build.nsis"
  // This file provides additional customization options

  // Custom NSIS script additions
  customNsisBinary: null,

  // Pre/post install scripts
  beforeInstall: async (context) => {
    console.log('Preparing Fox Fuel Diagnostics installation...');
  },

  afterInstall: async (context) => {
    console.log('Fox Fuel Diagnostics installation complete!');

    // Create required folders
    const folders = [
      'C:\\FoxFuel\\scans',
      'C:\\FoxFuel\\backups'
    ];

    const fs = require('fs');
    for (const folder of folders) {
      if (!fs.existsSync(folder)) {
        fs.mkdirSync(folder, { recursive: true });
        console.log(`Created folder: ${folder}`);
      }
    }
  },

  afterAllArtifactBuild: async (context) => {
    console.log('All artifacts built successfully!');
    console.log('Installer location:', context.artifactPaths);
  }
};

// NSIS Script template additions (used during build)
const nsisScriptAdditions = `
  ; Create required directories during installation
  CreateDirectory "C:\\FoxFuel\\scans"
  CreateDirectory "C:\\FoxFuel\\backups"

  ; Add registry entries for file association (optional)
  ; WriteRegStr HKCR ".foxfuel" "" "FoxFuelDiagnostics"
  ; WriteRegStr HKCR "FoxFuelDiagnostics" "" "Fox Fuel Diagnostics File"
  ; WriteRegStr HKCR "FoxFuelDiagnostics\\shell\\open\\command" "" '"$INSTDIR\\FoxFuelDiagnostics.exe" "%1"'
`;

// Export for potential use in custom build scripts
module.exports.nsisScriptAdditions = nsisScriptAdditions;
