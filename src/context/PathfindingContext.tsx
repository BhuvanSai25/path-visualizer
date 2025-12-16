import { createContext, useContext } from 'react';
import { AlgorithmType } from '../types';

export interface PathfindingContextType {
  // Grid State & Actions
  selectedAlgo: AlgorithmType;
  setSelectedAlgo: (algo: AlgorithmType) => void;
  isRunning: boolean;
  onRun: () => void;
  onClear: () => void;
  onClearPath: () => void;
  onRandomMaze: () => void;
  speed: string;
  setSpeed: (speed: string) => void;
  stats: {
    visited: number;
    pathLength: number;
  };
  startPos: { row: number; col: number };
  endPos: { row: number; col: number };
  onPositionChange: (type: 'start' | 'end', field: 'row' | 'col', value: number) => void;
  gridDimensions: { rows: number; cols: number };
  
  // Real Map State & Actions
  mode: 'GRID' | 'MAP';
  setMode: (mode: 'GRID' | 'MAP') => void;
  mapStats: { distance: string; duration: string; start: string; end: string } | null;
  onMapSearch: (type: 'start' | 'end', query: string) => void;
  onMapVisualize: () => void;
  onMapClear: () => void;
  onMapReset: () => void;
}

const PathfindingContext = createContext<PathfindingContextType | undefined>(undefined);

export const usePathfinding = () => {
  const context = useContext(PathfindingContext);
  if (!context) {
    throw new Error('usePathfinding must be used within a PathfindingProvider');
  }
  return context;
};

export default PathfindingContext;
