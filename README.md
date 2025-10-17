# Hill Climb Racing

A browser-based Hill Climb Racing style game featuring fuel management, collectibles, and dynamic terrain.

## Features

### Core Gameplay
- **Physics-based vehicle** with realistic terrain interaction
- **Procedural terrain generation** with endless hills
- **Fuel consumption** tied to acceleration
- **Game-over conditions**: fuel depletion or vehicle flip

### Collectibles & Scoring
- 🪙 **Coins**: Collectible items that increase score
- ⛽ **Fuel pickups**: Refuel your vehicle to continue the journey
- 📏 **Distance-based scoring**: Score increases with distance traveled
- 🏆 **Combined score**: Distance + coin bonuses

### HUD Elements
- **Fuel gauge**: Real-time visual fuel indicator with color-coded warnings
  - Green: >50% fuel
  - Orange: 20-50% fuel
  - Red: <20% fuel
- **Distance meter**: Tracks distance traveled in meters
- **Coin counter**: Shows coins collected
- **Score display**: Real-time score updates

### UI/UX
- **Start Menu**: Game introduction with controls
- **Game Over Screen**: Shows final stats with restart and menu options
- **Responsive design**: Adapts to different screen sizes
- **Touch support**: Mobile-friendly controls

### Visual Polish
- **Animated wheels**: Rotating wheels with spokes
- **Smooth animations**: Vehicle body rotation based on terrain
- **Gradient backgrounds**: Sky and terrain with depth
- **Bounce effects**: Collectibles bob up and down
- **Modern UI**: Glass-morphism effects and shadows

## Controls

- **Arrow Up / Arrow Right / W / D**: Accelerate (consumes fuel)
- **Arrow Down / Arrow Left / S / A**: Brake
- **Touch**: Tap top half to accelerate, bottom half to brake (mobile)

## Game Mechanics

### Fuel System
- Starts with 100% fuel
- Depletes when accelerating at 0.15% per frame
- Refuel pickups restore 40% fuel
- Game over when fuel reaches 0%

### Scoring
- Distance: 1 point per meter
- Coins: 10 points each
- Total score = Distance points + Coin bonuses

### Pickups
- Spawn procedurally along terrain
- 30% chance for fuel, 70% chance for coins
- Auto-collect when vehicle comes in range

## Technical Details

Built with vanilla JavaScript using HTML5 Canvas for rendering. No external dependencies required.

## How to Run

Simply open `index.html` in a modern web browser. No build process or server required.
