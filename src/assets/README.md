# Assets Directory

This directory contains game assets organized by type.

## Directory Structure

### `/sprites`
Contains sprite images for game entities:
- Vehicle sprites
- Terrain textures
- Pickup item sprites (coins, fuel)
- UI elements and icons
- Background elements

**Supported formats:** PNG, SVG, WebP

### `/sounds`
Contains audio files for game sound effects and music:
- Engine sounds
- Coin collection sound
- Fuel pickup sound
- Crash/game over sound
- Background music

**Supported formats:** MP3, WAV, OGG

## Adding New Assets

1. Place assets in the appropriate subdirectory
2. Use descriptive file names (e.g., `vehicle_main.png`, `coin_collect.wav`)
3. Import assets in JavaScript modules as needed:

```javascript
import vehicleSprite from '../assets/sprites/vehicle_main.png';
import coinSound from '../assets/sounds/coin_collect.mp3';
```

## Asset Guidelines

- **Sprites:** Use transparent backgrounds (PNG) for game entities
- **Audio:** Keep files small; use OGG or MP3 compression
- **Naming:** Use snake_case for file names
- **Organization:** Group related assets in subdirectories if needed

## Asset Pipeline

Assets are processed by Vite during build:
- Images are optimized and can be imported as URLs
- Audio files are copied to the dist folder
- Asset URLs are automatically resolved in production builds
