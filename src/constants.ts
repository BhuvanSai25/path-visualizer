export const GRID_ROWS = 25;
export const GRID_COLS = 50;

export const DEFAULT_START_NODE = { row: 12, col: 5 };
export const DEFAULT_END_NODE = { row: 12, col: 44 };

export const DELAY_SPEEDS = {
  Slow: 50,
  Medium: 25,
  Fast: 10,
  Instant: 0,
};

export const ALGORITHM_DESCRIPTIONS = {
  'Dijkstra': "The father of pathfinding. Guarantees the shortest path by exploring neighbors uniformly.",
  'A*': "The gold standard. Uses heuristics to guide the search towards the destination, much faster than Dijkstra.",
  'Breadth-First Search': "Explores layer by layer. Guarantees shortest path in unweighted graphs.",
  'Depth-First Search': "Explores as deep as possible before backtracking. Does NOT guarantee shortest path.",
  'Greedy Best-First': "Runs purely on heuristics. Very fast but often fails to find the shortest path.",
  'Bidirectional BFS': "Runs two simultaneous searches from Start and End. Meets in the middle for 2x efficiency.",
  'Bellman-Ford': "Computes shortest paths even with negative weights. Slower than Dijkstra (O(VE)), but robust.",
};