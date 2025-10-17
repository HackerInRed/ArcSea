# Hill Climb Racing

A browser-based Hill Climb Racing style game featuring fuel management, collectibles, and dynamic terrain.

## Features

### Core Gameplay
- **Physics-based vehicle** with realistic terrain interaction
- **Procedural terrain generation** with smooth, endless hills using noise algorithms
- **Progressive difficulty** - terrain becomes more challenging as you travel further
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

- **Arrow Up / W**: Accelerate (consumes fuel)
- **Arrow Down / S**: Brake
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

### Procedural Terrain Generation

The game features a sophisticated procedural terrain generation system with:

- **Noise-based generation**: Custom hash-based noise function with multiple octaves for natural terrain variation
- **Progressive difficulty**: Terrain parameters dynamically adjust based on distance traveled
  - Amplitude increases from 14% to 35% of screen height
  - Frequency increases for more challenging terrain features
  - Roughness increases to create steeper slopes
  - Additional noise octaves added over distance
- **Smooth interpolation**: Uses smooth-step interpolation between terrain points for fluid vehicle physics
- **Efficient streaming**: Generates terrain segments on-demand as player advances, with automatic pruning of old segments
- **Three-layer noise**: Combines large-scale hills, mid-scale variations, and fine details for realistic terrain
- **Visual feedback**: Terrain color gradually darkens as difficulty increases

The terrain generation ensures:
- Collision boundaries are precisely aligned with rendered terrain
- Seamless transitions between segments
- Consistent challenge progression
- Infinite procedural generation without repetition

## How to Run

Simply open `index.html` in a modern web browser. No build process or server required.
