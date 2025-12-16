# Pathfinding & Urban Navigation Engine

A high-performance interactive pathfinding visualizer built with **React 18**, **TypeScript**, and **OpenStreetMap**. 
This project demonstrates advanced graph algorithms and hybrid rendering techniques to achieve 60 FPS performance on complex grids.

## 🚀 Live Demo
(https://path-visualizer-navigation.vercel.app/)

## ✨ Key Features
* **Hybrid Rendering Engine:** Bypasses React Virtual DOM for O(1) imperative animations, sustaining 60 FPS.
* **Advanced Algorithms:** Visualizes Dijkstra, A*, BFS, Bidirectional BFS, DFS, Greedy Best-First Search and Bellman Ford Algorithms. 
* **Real-World Maps:** Integrates Leaflet.js and Overpass API to parse raw OpenStreetMap vector data.
* **Interactive Maze Generation:** Uses Recursive Division to build complex testing environments.
* **Optimized Data Structures:** Custom MinHeap implementation for O(E log V) graph traversal.

## 🛠️ Tech Stack
* **Frontend:** React, TypeScript, Tailwind CSS, Vite
* **State Management:** React Context API
* **Geospatial:** Leaflet.js, OpenStreetMap API


## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`
