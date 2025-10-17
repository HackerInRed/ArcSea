# Hill Climb Racing

A browser-based Hill Climb Racing style game featuring fuel management, collectibles, and dynamic terrain.

## Features

### Core Gameplay
- **Advanced physics-based vehicle** with separate chassis and wheel rigid bodies
- **Suspension system** with springs connecting wheels to chassis
- **Realistic collision detection** for wheels and chassis against terrain
- **Flip detection** that triggers game over when vehicle rotates too far
- **Procedural terrain generation** with endless hills
- **Fuel consumption** tied to acceleration
- **Game-over conditions**: fuel depletion, vehicle flip, or falling off screen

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

### Physics System

The game implements a custom physics engine with the following features:

#### Rigid Body Dynamics
- **Chassis**: Main vehicle body with mass, position, velocity, rotation, and angular velocity
- **Wheels**: Two independent wheel bodies (front and rear) with their own physics properties
- **Moment of Inertia**: Proper rotational physics for realistic vehicle behavior

#### Suspension System
- **Spring Forces**: Suspension springs connect each wheel to the chassis
- **Damping**: Velocity-based damping prevents excessive oscillation
- **Configurable Parameters**: Adjustable stiffness and damping coefficients

#### Collision Detection & Resolution
- **Wheel-Terrain Collision**: 
  - Detects ground contact for each wheel independently
  - Computes terrain normal and tangent vectors for proper surface interaction
  - Applies restitution (bounce) based on impact velocity
- **Chassis-Terrain Collision**:
  - Multiple sample points on chassis body for accurate collision
  - Prevents chassis from penetrating terrain
  - Applies impact forces to maintain realistic behavior

#### Forces & Dynamics
- **Gravity**: Applied to both chassis and wheels
- **Engine Torque**: Accelerates wheels when player presses forward
- **Brake Forces**: Decelerates wheels and vehicle
- **Friction**: Ground friction and wheel friction for realistic traction
- **Air Resistance**: Velocity-dependent drag forces

#### Rotation & Flip Detection
- **Angular Velocity Limits**: Prevents unrealistic spinning
- **Flip Angle Threshold**: Monitors vehicle rotation (game over at ~126°)
- **Normalized Angles**: Proper angle wrapping for accurate flip detection

#### Integration & Sub-stepping
- **Sub-step Integration**: 3 physics sub-steps per frame for stability
- **Verlet-style Integration**: Position and velocity updated per sub-step
- **Force Accumulation**: Forces are accumulated and applied each sub-step

## How to Run

Simply open `index.html` in a modern web browser. No build process or server required.
