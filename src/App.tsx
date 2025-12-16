import React, { useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import Node from './components/Node';
import RealMap from './components/RealMap';
import { AlgorithmType, GridNode, NodeType } from './types';
import { GRID_ROWS, GRID_COLS, DEFAULT_START_NODE, DEFAULT_END_NODE, DELAY_SPEEDS } from './constants';
import { dijkstra, aStar, bfs, dfs, greedyBestFirst, bidirectionalBFS, bellmanFord, getNodesInShortestPathOrder } from './services/pathfinding';
import { generateRecursiveDivisionMaze } from './services/maze';
import { ZoomIn, ZoomOut, Maximize } from 'lucide-react';
import PathfindingContext from './context/PathfindingContext';

const App: React.FC = () => {
  // --- APP MODE ---
  const [mode, setMode] = useState<'GRID' | 'MAP'>('GRID');

  // --- GRID State ---
  const [grid, setGrid] = useState<GridNode[][]>([]);
  const [selectedAlgo, setSelectedAlgo] = useState<AlgorithmType>(AlgorithmType.DIJKSTRA);
  const [isRunning, setIsRunning] = useState(false);
  const [isPathFound, setIsPathFound] = useState(false); 
  const [speed, setSpeed] = useState<string>('Fast');
  const [stats, setStats] = useState({ visited: 0, pathLength: 0 });
  const [zoom, setZoom] = useState(1);
  const outerContainerRef = useRef<HTMLDivElement>(null);
  const [mouseIsPressed, setMouseIsPressed] = useState(false);
  const [movingStart, setMovingStart] = useState(false);
  const [movingEnd, setMovingEnd] = useState(false);
  const [startPos, setStartPos] = useState(DEFAULT_START_NODE);
  const [endPos, setEndPos] = useState(DEFAULT_END_NODE);

  // --- MAP State ---
  const [mapStats, setMapStats] = useState<{ distance: string; duration: string; start: string; end: string } | null>(null);
  const [triggerMapVisualize, setTriggerMapVisualize] = useState(false);
  const [triggerMapReset, setTriggerMapReset] = useState(false);
  const [triggerMapClearPath, setTriggerMapClearPath] = useState(false);
  const [mapSearchQuery, setMapSearchQuery] = useState<{type: 'start'|'end', query: string} | null>(null);

  // --- Refs for Grid Performance ---
  const stateRef = useRef({
    grid,
    isRunning,
    isPathFound,
    mouseIsPressed,
    movingStart,
    movingEnd,
    startPos,
    endPos,
    selectedAlgo
  });

  useEffect(() => {
    stateRef.current = {
      grid,
      isRunning,
      isPathFound,
      mouseIsPressed,
      movingStart,
      movingEnd,
      startPos,
      endPos,
      selectedAlgo
    };
  }, [grid, isRunning, isPathFound, mouseIsPressed, movingStart, movingEnd, startPos, endPos, selectedAlgo]);


  // --- Initialization ---

  const createNode = (col: number, row: number): GridNode => {
    return {
      col,
      row,
      type: NodeType.EMPTY,
      distance: Infinity,
      isVisited: false,
      isWall: false,
      previousNode: null,
      fCost: Infinity,
      gCost: Infinity,
      hCost: Infinity,
    };
  };

  const getInitialGrid = () => {
    const newGrid: GridNode[][] = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      const currentRow: GridNode[] = [];
      for (let col = 0; col < GRID_COLS; col++) {
        currentRow.push(createNode(col, row));
      }
      newGrid.push(currentRow);
    }
    // Set Start/End
    newGrid[DEFAULT_START_NODE.row][DEFAULT_START_NODE.col].type = NodeType.START;
    newGrid[DEFAULT_END_NODE.row][DEFAULT_END_NODE.col].type = NodeType.END;
    return newGrid;
  };

  useEffect(() => {
    setGrid(getInitialGrid());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- Grid Interaction Logic ---

  // Helper to modify grid walls without mutating state directly improperly
  const toggleWall = (currentGrid: GridNode[][], row: number, col: number) => {
    const newGrid = currentGrid.map(r => [...r]); // Shallow copy rows
    const node = { ...newGrid[row][col] }; // Copy node
    newGrid[row][col] = node;

    if (node.type === NodeType.START || node.type === NodeType.END) return currentGrid;

    node.isWall = !node.isWall;
    node.type = node.isWall ? NodeType.WALL : NodeType.EMPTY;
    
    return newGrid;
  };

  const moveStartNodeLogic = (currentGrid: GridNode[][], row: number, col: number, currentStart: {row: number, col: number}) => {
    const newGrid = currentGrid.map(r => [...r]);
    // Clear old start
    newGrid[currentStart.row][currentStart.col] = { 
        ...newGrid[currentStart.row][currentStart.col], 
        type: NodeType.EMPTY, 
        isWall: false 
    };
    // Set new start
    newGrid[row][col] = { 
        ...newGrid[row][col], 
        type: NodeType.START, 
        isWall: false 
    };
    return newGrid;
  };

  const moveEndNodeLogic = (currentGrid: GridNode[][], row: number, col: number, currentEnd: {row: number, col: number}) => {
    const newGrid = currentGrid.map(r => [...r]);
    // Clear old end
    newGrid[currentEnd.row][currentEnd.col] = { 
        ...newGrid[currentEnd.row][currentEnd.col], 
        type: NodeType.EMPTY, 
        isWall: false 
    };
    // Set new end
    newGrid[row][col] = { 
        ...newGrid[row][col], 
        type: NodeType.END, 
        isWall: false 
    };
    return newGrid;
  };

  // --- Event Handlers (Stable) ---

  const handleMouseDown = useCallback((row: number, col: number) => {
    const { isRunning, grid, startPos, endPos, isPathFound } = stateRef.current;
    if (isRunning) return;

    if (row === startPos.row && col === startPos.col) {
      setMovingStart(true);
      setMouseIsPressed(true);
      return;
    }
    if (row === endPos.row && col === endPos.col) {
      setMovingEnd(true);
      setMouseIsPressed(true);
      return;
    }

    const newGrid = toggleWall(grid, row, col);
    setGrid(newGrid);
    setMouseIsPressed(true);

    if (isPathFound) {
       clearVisualization(false);
    }
  }, []);

  const handleMouseEnter = useCallback((row: number, col: number) => {
    const { isRunning, mouseIsPressed, movingStart, movingEnd, grid, startPos, endPos, isPathFound } = stateRef.current;
    
    if (!mouseIsPressed || isRunning) return;

    if (movingStart) {
      if (grid[row][col].type !== NodeType.WALL && grid[row][col].type !== NodeType.END) {
        const newGrid = moveStartNodeLogic(grid, row, col, startPos);
        setStartPos({ row, col });
        setGrid(newGrid);
        if (isPathFound) visualizeInstant(newGrid, { row, col }, endPos);
      }
      return;
    }

    if (movingEnd) {
      if (grid[row][col].type !== NodeType.WALL && grid[row][col].type !== NodeType.START) {
        const newGrid = moveEndNodeLogic(grid, row, col, endPos);
        setEndPos({ row, col });
        setGrid(newGrid);
        if (isPathFound) visualizeInstant(newGrid, startPos, { row, col });
      }
      return;
    }

    const newGrid = toggleWall(grid, row, col);
    setGrid(newGrid);
  }, []);

  const handleMouseUp = useCallback(() => {
    setMouseIsPressed(false);
    setMovingStart(false);
    setMovingEnd(false);
  }, []);


  // --- Algorithm Logic ---

  const computeAlgorithm = (gridCopy: GridNode[][], sPos: {row: number, col: number}, ePos: {row: number, col: number}, algo: AlgorithmType) => {
    const startNode = gridCopy[sPos.row][sPos.col];
    const endNode = gridCopy[ePos.row][ePos.col];
    
    let visitedNodesInOrder: GridNode[] = [];
    let nodesInShortestPathOrder: GridNode[] = [];
    const startTime = performance.now();

    switch (algo) {
      case AlgorithmType.DIJKSTRA:
        visitedNodesInOrder = dijkstra(gridCopy, startNode, endNode);
        nodesInShortestPathOrder = getNodesInShortestPathOrder(endNode);
        break;
      case AlgorithmType.A_STAR:
        visitedNodesInOrder = aStar(gridCopy, startNode, endNode);
        nodesInShortestPathOrder = getNodesInShortestPathOrder(endNode);
        break;
      case AlgorithmType.BFS:
        visitedNodesInOrder = bfs(gridCopy, startNode, endNode);
        nodesInShortestPathOrder = getNodesInShortestPathOrder(endNode);
        break;
      case AlgorithmType.DFS:
        visitedNodesInOrder = dfs(gridCopy, startNode, endNode);
        nodesInShortestPathOrder = getNodesInShortestPathOrder(endNode);
        break;
      case AlgorithmType.GREEDY:
        visitedNodesInOrder = greedyBestFirst(gridCopy, startNode, endNode);
        nodesInShortestPathOrder = getNodesInShortestPathOrder(endNode);
        break;
      case AlgorithmType.BIDIRECTIONAL_BFS:
        const result = bidirectionalBFS(gridCopy, startNode, endNode);
        visitedNodesInOrder = result.visited;
        nodesInShortestPathOrder = result.path;
        break;
      case AlgorithmType.BELLMAN_FORD:
        visitedNodesInOrder = bellmanFord(gridCopy, startNode, endNode);
        nodesInShortestPathOrder = getNodesInShortestPathOrder(endNode);
        break;
    }
    const endTime = performance.now();
    
    if (nodesInShortestPathOrder.length === 1 && nodesInShortestPathOrder[0] === endNode && visitedNodesInOrder.length > 0) {
         if (!endNode.previousNode && algo !== AlgorithmType.BIDIRECTIONAL_BFS) {
             nodesInShortestPathOrder = [];
         }
    }

    return { visitedNodesInOrder, nodesInShortestPathOrder, time: endTime - startTime };
  };

  const visualizeAlgorithm = async () => {
    if (isRunning) return;
    clearVisualization();
    setIsRunning(true);
    await new Promise(r => setTimeout(r, 100));

    const gridCopy = grid.map(row => row.map(node => ({ ...node })));
    
    const { visitedNodesInOrder, nodesInShortestPathOrder } = computeAlgorithm(gridCopy, startPos, endPos, selectedAlgo);

    setStats({
      visited: visitedNodesInOrder.length,
      pathLength: nodesInShortestPathOrder.length,
    });

    await animateAlgorithm(visitedNodesInOrder, nodesInShortestPathOrder);
    setIsRunning(false);
    setIsPathFound(true);
  };

  const visualizeInstant = (currentGrid: GridNode[][], sPos: {row: number, col: number}, ePos: {row: number, col: number}) => {
    removeVisualClasses();

    const gridCopy = currentGrid.map(row => row.map(node => ({ 
        ...node, 
        isVisited: false, 
        previousNode: null, 
        distance: Infinity, 
        fCost: Infinity, 
        gCost: Infinity 
    })));
    
    const { visitedNodesInOrder, nodesInShortestPathOrder } = computeAlgorithm(gridCopy, sPos, ePos, stateRef.current.selectedAlgo);
    
    setStats({
      visited: visitedNodesInOrder.length,
      pathLength: nodesInShortestPathOrder.length,
    });

    // PERFORMANCE OPTIMIZATION:
    // Direct DOM manipulation used here to bypass React reconciliation
    // overhead for instant feedback during drag interactions.
    for (let i = 0; i < visitedNodesInOrder.length; i++) {
        const node = visitedNodesInOrder[i];
        if ((node.row === sPos.row && node.col === sPos.col) || 
            (node.row === ePos.row && node.col === ePos.col)) continue;
        
        const element = document.getElementById(`node-${node.row}-${node.col}`);
        if (element) element.className = element.className + ' node-visited';
    }

    for (let i = 0; i < nodesInShortestPathOrder.length; i++) {
        const node = nodesInShortestPathOrder[i];
         if ((node.row === sPos.row && node.col === sPos.col) || 
            (node.row === ePos.row && node.col === ePos.col)) continue;
        
        const element = document.getElementById(`node-${node.row}-${node.col}`);
        if (element) element.className = element.className.replace('node-visited', '') + ' node-path';
    }
  };

  const animateAlgorithm = async (visitedNodes: GridNode[], pathNodes: GridNode[]) => {
    const speedMs = DELAY_SPEEDS[speed as keyof typeof DELAY_SPEEDS];

    for (let i = 0; i < visitedNodes.length; i++) {
      const node = visitedNodes[i];
      if ((node.row === startPos.row && node.col === startPos.col) || 
          (node.row === endPos.row && node.col === endPos.col)) continue;

      // PERFORMANCE OPTIMIZATION:
      // Direct DOM manipulation used here to ensure 60fps animations 
      // without triggering full React component re-renders for every node visit.
      const element = document.getElementById(`node-${node.row}-${node.col}`);
      if (element) element.className = element.className + ' node-visited';
      
      if (speedMs > 0) await new Promise(r => setTimeout(r, speedMs));
    }

    for (let i = 0; i < pathNodes.length; i++) {
        const node = pathNodes[i];
         if ((node.row === startPos.row && node.col === startPos.col) || 
          (node.row === endPos.row && node.col === endPos.col)) continue;
        
        const element = document.getElementById(`node-${node.row}-${node.col}`);
        if (element) element.className = element.className.replace('node-visited', '') + ' node-path';
        
        if (speedMs > 0) await new Promise(r => setTimeout(r, speedMs * 2)); 
    }
  };

  // --- Utility / UI Handlers ---

  const removeVisualClasses = () => {
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const element = document.getElementById(`node-${row}-${col}`);
        if (element) {
          element.classList.remove('node-visited', 'node-path');
        }
      }
    }
  };

  const clearVisualization = (resetStats = true) => {
    removeVisualClasses();
    const newGrid = grid.map(row => row.map(node => ({
        ...node,
        isVisited: false,
        previousNode: null,
        distance: Infinity,
        fCost: Infinity, 
        gCost: Infinity, 
        hCost: Infinity
    })));
    setGrid(newGrid);
    setIsPathFound(false);
    if (resetStats) {
        setStats({ visited: 0, pathLength: 0 });
    }
  };

  const clearBoard = () => {
    removeVisualClasses();
    const newGrid = getInitialGrid();
    setGrid(newGrid);
    setStartPos(DEFAULT_START_NODE);
    setEndPos(DEFAULT_END_NODE);
    setStats({ visited: 0, pathLength: 0 });
    setIsPathFound(false);
  };

  const generateMaze = () => {
    if (isRunning) return;
    clearVisualization();
    const mazeGrid = generateRecursiveDivisionMaze(getInitialGrid(), startPos, endPos);
    setGrid(mazeGrid);
  };
  
  const handleManualPositionChange = (type: 'start' | 'end', field: 'row' | 'col', value: number) => {
    if (isRunning) return;
    if (isNaN(value)) return;

    let newVal = value;
    if (field === 'row') {
      if (newVal < 0) newVal = 0;
      if (newVal >= GRID_ROWS) newVal = GRID_ROWS - 1;
    } else {
      if (newVal < 0) newVal = 0;
      if (newVal >= GRID_COLS) newVal = GRID_COLS - 1;
    }

    const currentPos = type === 'start' ? startPos : endPos;
    const otherPos = type === 'start' ? endPos : startPos;
    const newRow = field === 'row' ? newVal : currentPos.row;
    const newCol = field === 'col' ? newVal : currentPos.col;

    if (newRow === otherPos.row && newCol === otherPos.col) return;

    let newGrid = [...grid];
    if (type === 'start') {
        newGrid = moveStartNodeLogic(grid, newRow, newCol, startPos);
        setStartPos({ row: newRow, col: newCol });
        if (isPathFound) visualizeInstant(newGrid, { row: newRow, col: newCol }, endPos);
    } else {
        newGrid = moveEndNodeLogic(grid, newRow, newCol, endPos);
        setEndPos({ row: newRow, col: newCol });
        if (isPathFound) visualizeInstant(newGrid, startPos, { row: newRow, col: newCol });
    }
    setGrid(newGrid);
  };

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.2));
  const handleFitScreen = () => {
    if (outerContainerRef.current) {
        const { clientWidth, clientHeight } = outerContainerRef.current;
        const gridWidth = GRID_COLS * 25 + 64; 
        const gridHeight = GRID_ROWS * 25 + 64;
        const newZoom = Math.min(clientWidth / gridWidth, clientHeight / gridHeight, 1) * 0.95; 
        setZoom(newZoom);
    }
  };

  const contextValue = {
      selectedAlgo, setSelectedAlgo,
      isRunning, onRun: visualizeAlgorithm,
      onClear: clearBoard, onClearPath: () => clearVisualization(true),
      onRandomMaze: generateMaze,
      speed, setSpeed,
      stats, startPos, endPos,
      onPositionChange: handleManualPositionChange,
      gridDimensions: { rows: GRID_ROWS, cols: GRID_COLS },
      mode, setMode,
      mapStats,
      onMapSearch: (type: 'start'|'end', query: string) => setMapSearchQuery({ type, query }),
      onMapVisualize: () => setTriggerMapVisualize(true),
      onMapReset: () => setTriggerMapReset(true),
      onMapClear: () => setTriggerMapClearPath(true)
  };

  return (
    <PathfindingContext.Provider value={contextValue}>
    <div className="flex flex-col md:flex-row h-screen bg-slate-950 overflow-hidden">
      <Sidebar />
      
      {/* GRID MODE VIEWPORT */}
      {mode === 'GRID' && (
      <div className="flex-1 relative h-full overflow-hidden bg-slate-900/50">
        
        {/* ADDED INSTRUCTION HERE */}
        <div className="absolute top-6 left-1/2 transform -translate-x-1/2 bg-slate-900/80 backdrop-blur-sm px-4 py-2 rounded-full border border-slate-700 shadow-xl z-20 text-xs md:text-sm text-slate-300 pointer-events-none whitespace-nowrap">
           Drag and Drop START(Green) and END(Red) points
        </div>

        <div 
          ref={outerContainerRef}
          className="w-full h-full overflow-auto flex p-4"
        >
          <div 
            className="bg-slate-900 shadow-2xl rounded-lg border border-slate-800 p-4 select-none m-auto transition-transform duration-200 ease-out origin-center"
            style={{ 
               display: 'grid', 
               gridTemplateColumns: `repeat(${GRID_COLS}, 24px)`,
               gap: '1px',
               transform: `scale(${zoom})`,
            }}
            onMouseLeave={handleMouseUp}
          >
            {grid.map((row, rowIdx) => 
              row.map((node, colIdx) => (
                <Node
                  key={`${rowIdx}-${colIdx}`}
                  row={node.row}
                  col={node.col}
                  type={node.type}
                  width={24}
                  height={24}
                  onMouseDown={handleMouseDown}
                  onMouseEnter={handleMouseEnter}
                  onMouseUp={handleMouseUp}
                />
              ))
            )}
          </div>
        </div>

        {/* Legend */}
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-slate-900/90 border border-slate-700 rounded-full px-6 py-2 flex gap-6 text-xs text-slate-300 shadow-xl backdrop-blur-sm whitespace-nowrap z-10 pointer-events-none">
           <div className="flex items-center gap-2"><div className="w-3 h-3 bg-emerald-500 rounded-sm"></div> <span className="hidden sm:inline">Start</span></div>
           <div className="flex items-center gap-2"><div className="w-3 h-3 bg-rose-500 rounded-sm"></div> <span className="hidden sm:inline">Target</span></div>
           <div className="flex items-center gap-2"><div className="w-3 h-3 bg-slate-800 border border-slate-600 rounded-sm"></div> <span className="hidden sm:inline">Wall</span></div>
           <div className="flex items-center gap-2"><div className="w-3 h-3 bg-blue-500 rounded-full"></div> <span className="hidden sm:inline">Visited</span></div>
           <div className="flex items-center gap-2"><div className="w-3 h-3 bg-amber-400 rounded-sm"></div> <span className="hidden sm:inline">Path</span></div>
        </div>

        {/* Zoom Controls */}
        <div className="absolute bottom-20 right-6 flex flex-col gap-2 z-20">
            <button onClick={handleFitScreen} className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-3 rounded-full shadow-lg border border-slate-600"><Maximize size={20} /></button>
            <button onClick={handleZoomIn} className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-3 rounded-full shadow-lg border border-slate-600"><ZoomIn size={20} /></button>
            <button onClick={handleZoomOut} className="bg-slate-800 hover:bg-slate-700 text-slate-300 p-3 rounded-full shadow-lg border border-slate-600"><ZoomOut size={20} /></button>
        </div>
      </div>
      )}

      {/* MAP MODE VIEWPORT */}
      {mode === 'MAP' && (
        <div className="flex-1 relative h-full bg-slate-900">
           <RealMap 
             onStatsUpdate={setMapStats}
             searchQuery={mapSearchQuery}
             selectedAlgo={selectedAlgo}
             triggerVisualize={triggerMapVisualize}
             setTriggerVisualize={setTriggerMapVisualize}
             triggerReset={triggerMapReset}
             setTriggerReset={setTriggerMapReset}
             triggerClearPath={triggerMapClearPath}
             setTriggerClearPath={setTriggerMapClearPath}
           />
        </div>
      )}
    </div>
    </PathfindingContext.Provider>
  );
};

export default App;