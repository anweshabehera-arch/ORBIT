# ORBIT — Beyond the Known 🌌

> An immersive 3D cosmic exploration experience that brings the Solar System to life through interactive planetary exploration, discovery tracking, and a cinematic space environment.

## Overview

**ORBIT — Beyond the Known** is an interactive web-based space exploration experience designed to make exploring our Solar System feel immersive and engaging.

Instead of presenting planets as static images or textbook diagrams, ORBIT allows users to explore a 3D Solar System, interact with celestial bodies, follow orbital paths, learn about planets, and build their own discovery progress through an interactive exploration experience.

The project combines 3D visualization, interactive UI elements, immersive visual design, and persistent discovery tracking to create an engaging cosmic experience directly in the browser.

---

## ✨ Features

### 🌌 Immersive Cosmic Environment
- Animated starfield environment
- Cinematic space-inspired interface
- Atmospheric visual effects
- Parallax and motion effects
- Custom cursor experience
- Immersive exploration interface

### 🪐 Interactive 3D Solar System
- Interactive Solar System featuring the Sun and all eight planets
- Planetary orbit paths
- Animated celestial motion
- Planet selection and interaction
- Camera focus and tracking
- Zoom controls
- Mouse-based camera navigation
- Planet hover effects and visual feedback

### 🌙 Earth–Moon Exploration
- Interactive Moon satellite
- Independent Moon selection
- Lunar orbit around Earth
- Crater-inspired lunar surface texture
- Moon information panel
- Exploration of the Earth–Moon relationship

### 🔭 Planetary Information
Select celestial bodies to explore their information through interactive panels.

Explore:
- The Sun
- Mercury
- Venus
- Earth
- Moon
- Mars
- Jupiter
- Saturn
- Uranus
- Neptune

### 🏆 Discovery Archive

ORBIT includes a persistent Discovery Archive that tracks exploration progress.

Features include:
- Discovery tracking for the Sun and eight planets
- Discovery progress counter
- Exploration history and discovery log
- Persistent progress across page refreshes
- Achievement unlocking system

### 🎖️ Achievements

Unlock achievements as you explore:

| Achievement | Description |
|---|---|
| First Contact | Make your first discovery |
| Solar Explorer | Explore the Solar System |
| Inner Worlds | Discover the inner planets |
| Gas Giants | Discover the gas giants |
| Ice Giants | Discover the ice giants |
| Cosmic Cartographer | Complete the planetary discovery journey |

### ⚙️ Exploration Controls

- Select celestial bodies to focus your exploration
- Hover over planets for interactive feedback
- Drag to navigate the view
- Zoom in and out
- Pause and resume exploration
- Reset the Solar System view
- Track your discoveries through the archive

### 💾 Persistent Progress

Discovery progress and achievements are saved locally in the browser using local storage, allowing progress to remain available across page refreshes on the same browser.

### ℹ️ About ORBIT

An About section introduces the experience and provides a way to return to exploration.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React | Component-based user interface |
| TypeScript | Type-safe application development |
| Vite | Development server and build tooling |
| Three.js | Interactive 3D Solar System visualization |
| WebGL | Browser-based 3D rendering |
| CSS | Interface styling, animations, and visual effects |
| LocalStorage | Persistent discovery progress and achievements |

---

## 🏗️ Project Structure

```text
ORBIT/
├── public/             # Static assets
├── src/                # Application source code
│   ├── components/     # UI components
│   ├── ...             # Application modules
├── index.html          # Application entry HTML
├── package.json        # Dependencies and scripts
├── tsconfig.json      # TypeScript configuration
├── vite.config.ts      # Vite configuration
└── README.md           # Project documentation
```

*The structure above is a simplified overview.*

---

## 🚀 Getting Started

### Prerequisites

- Node.js
- npm
- A modern web browser with WebGL support

### 1. Clone the repository

```bash
git clone https://github.com/anweshabehera-arch/ORBIT.git
```

### 2. Navigate into the project

```bash
cd ORBIT
```

### 3. Install dependencies

```bash
npm install
```

### 4. Start the development server

```bash
npm run dev
```

### 5. Open ORBIT in your browser

Visit the local URL displayed by Vite, typically:

```text
http://localhost:5173/
```

---

## 📦 Production Build

To create a production build:

```bash
npm run build
```

Vite generates the production-ready files inside the `dist/` directory.

---

## 🎮 Exploration Experience

ORBIT is designed around exploration rather than a traditional static information page.

The experience includes:

1. Enter the cosmic environment.
2. Begin exploration.
3. Navigate the 3D Solar System.
4. Select celestial bodies.
5. Explore planetary information.
6. Discover new planets.
7. Unlock achievements.
8. Track progress in the Discovery Archive.

---

## 🏅 Discovery System

The discovery system encourages users to explore the Solar System progressively.

- The Sun and eight planets are part of the discovery tracking system.
- The Moon can be explored independently.
- Discovery progress is tracked through the archive.
- Achievements unlock based on exploration milestones.
- Progress is stored locally in the browser.

---

## 🌐 Browser Compatibility

ORBIT requires a modern browser with WebGL support.

Performance may vary depending on:
- GPU capabilities
- Browser support
- Device performance
- Available memory
- WebGL compatibility

---

## 🔒 Privacy

ORBIT is designed as a browser-based exploration experience.

- No account registration is required.
- Discovery progress is stored locally in the browser.
- The project does not require a user account or backend database for its core exploration functionality.

Clearing the browser's local storage may reset locally saved exploration progress.

---

## 🎯 Project Goals

- Make Solar System exploration interactive and engaging.
- Demonstrate browser-based 3D visualization.
- Combine scientific exploration with immersive UI design.
- Encourage curiosity about celestial bodies.
- Create a gamified learning experience through discovery and achievements.

---

## 🔮 Future Possibilities

Potential future improvements:

- More detailed planetary information
- Additional celestial bodies
- Guided astronomy missions
- Interactive educational challenges
- Expanded discovery achievements
- Improved accessibility
- Mobile optimization
- Additional astronomical exploration environments

These are potential future improvements and are not necessarily implemented in the current version.

---

## 👩‍💻 Author

**Anwesha Behera**

B.Tech Computer Science & Engineering Student

GitHub: [@anweshabehera-arch](https://github.com/anweshabehera-arch)

---

## 📄 License

License information has not yet been specified.

---

<p align="center">
  <b>ORBIT — Beyond the Known</b><br>
  Explore. Discover. Go Beyond. 🌌
</p>