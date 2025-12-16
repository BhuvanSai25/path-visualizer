export enum AlgorithmType {
  DIJKSTRA = 'Dijkstra',
  A_STAR = 'A*',
  BFS = 'Breadth-First Search',
  DFS = 'Depth-First Search',
  GREEDY = 'Greedy Best-First',
  BIDIRECTIONAL_BFS = 'Bidirectional BFS',
  BELLMAN_FORD = 'Bellman-Ford',
}

export enum NodeType {
  EMPTY = 'EMPTY',
  WALL = 'WALL',
  START = 'START',
  END = 'END',
  VISITED = 'VISITED',
  PATH = 'PATH',
}

export interface GridNode {
  row: number;
  col: number;
  type: NodeType;
  distance: number;
  isVisited: boolean;
  isWall: boolean;
  previousNode: GridNode | null;
  // A* specifics
  fCost: number;
  gCost: number;
  hCost: number;
}

export interface PathResult {
  path: GridNode[];
  visitedNodes: GridNode[];
  executionTime: number;
  completed: boolean;
}

// --- REAL MAP TYPES ---

export interface MapNode {
  id: string; // OSM Node ID
  lat: number;
  lon: number;
  neighbors: { node: MapNode; weight: number }[];
  // Algo props
  distance: number;
  fCost: number;
  gCost: number;
  hCost: number;
  visited: boolean;
  previous: MapNode | null;
}

// --- EXTERNAL DATA TYPES ---

export interface OSMElement {
  type: 'node' | 'way';
  id: number;
  lat?: number;
  lon?: number;
  nodes?: number[]; // For ways
  tags?: Record<string, string>;
}

// Minimal Leaflet Interface to avoid 'any'
export interface LeafletMap {
  setView: (center: [number, number], zoom: number) => LeafletMap;
  on: (event: string, fn: (e: any) => void) => void;
  remove: () => void;
  fitBounds: (bounds: any, options?: any) => void;
}

export interface LeafletLayer {
  addTo: (map: LeafletMap) => any;
  remove: () => void;
  clearLayers: () => void;
}

export interface LeafletL {
  map: (element: HTMLElement) => LeafletMap;
  tileLayer: (url: string, options?: any) => LeafletLayer;
  layerGroup: () => LeafletLayer;
  marker: (coords: [number, number], options?: any) => LeafletLayer;
  circleMarker: (coords: [number, number], options?: any) => LeafletLayer;
  polyline: (coords: [number, number][], options?: any) => LeafletLayer;
  divIcon: (options: any) => any;
  latLngBounds: (c1: [number, number] | number[], c2: [number, number] | number[]) => any;
}
