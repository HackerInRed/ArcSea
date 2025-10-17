# Hill Climb Racing - Web Clone

A browser-based Hill Climb Racing style game featuring fuel management, collectibles, and dynamic terrain. Built with vanilla JavaScript using HTML5 Canvas and modern ES6 modules.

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

## Project Structure

```
hill-climb-racing-clone/
├── index.html                 # Main HTML entry point
├── package.json               # Project dependencies and scripts
├── vite.config.js             # Vite build configuration
├── src/
│   ├── main.js                # Application entry point
│   ├── styles/
│   │   └── main.css           # Main stylesheet
│   ├── game/
│   │   ├── Game.js            # Main game controller
│   │   ├── entities/
│   │   │   ├── Vehicle.js     # Vehicle physics and rendering
│   │   │   ├── Terrain.js     # Procedural terrain generation
│   │   │   └── Pickup.js      # Collectible items (coins, fuel)
│   │   ├── controls/
│   │   │   └── InputManager.js # Keyboard and touch input handling
│   │   └── utils/
│   │       ├── constants.js   # Game constants and configuration
│   │       └── math.js        # Math utility functions
│   ├── ui/
│   │   ├── HudManager.js      # HUD updates and display
│   │   └── MenuManager.js     # Menu state management
│   └── assets/
│       ├── sprites/           # Game sprites (SVG placeholders)
│       └── sounds/            # Audio files and palette
└── public/                    # Static assets
```

## Technology Stack

- **Vanilla JavaScript (ES6+)**: Modern JavaScript with modules
- **HTML5 Canvas**: For game rendering
- **CSS3**: Styling with custom properties and gradients
- **Vite**: Fast build tool and dev server
- **No external dependencies**: Lightweight and self-contained

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd hill-climb-racing-clone
```

2. Install dependencies:
```bash
npm install
```

### Development

Run the development server:
```bash
npm run dev
```

The game will open in your browser at `http://localhost:3000`

### Build for Production

Create an optimized production build:
```bash
npm run build
```

The built files will be in the `dist/` directory.

### Preview Production Build

Preview the production build locally:
```bash
npm run preview
```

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

## Architecture

### Modular Design

The codebase follows a modular architecture:

- **Entities**: Game objects with their own update and render logic
- **Controls**: Input handling separated from game logic
- **UI**: UI updates managed independently
- **Utils**: Shared utilities and constants

### Asset Pipeline

Assets are managed by Vite:
- Images are optimized and bundled
- Can be imported as ES6 modules
- Supports hot module replacement in development

### Build Process

Vite provides:
- Fast HMR (Hot Module Replacement) during development
- Optimized production builds with tree-shaking
- Code splitting and lazy loading support
- Source maps for debugging

## Extending the Game

### Adding New Entities

1. Create a new class in `src/game/entities/`
2. Implement `update()` and `draw()` methods
3. Import and instantiate in `Game.js`

### Adding Assets

1. Place sprites in `src/assets/sprites/`
2. Place sounds in `src/assets/sounds/`
3. Import in your module:
```javascript
import sprite from '../assets/sprites/my-sprite.png';
```

### Modifying Game Constants

Edit `src/game/utils/constants.js` to adjust:
- Physics parameters
- Fuel consumption rates
- Scoring multipliers
- And more

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
