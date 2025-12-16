import { GridNode, NodeType } from '../types';
import { GRID_ROWS, GRID_COLS } from '../constants';

// Helper to get random integer in range [min, max]
const getRand = (min: number, max: number) => {
  return Math.floor(Math.random() * (max - min + 1) + min);
};

export const generateRecursiveDivisionMaze = (
  grid: GridNode[][], 
  startPos: { row: number; col: number }, 
  endPos: { row: number; col: number }
): GridNode[][] => {
  // Reset grid but keep start/end
  const newGrid = grid.map(row => row.map(node => ({ ...node, isWall: false, type: NodeType.EMPTY })));

  newGrid[startPos.row][startPos.col].type = NodeType.START;
  newGrid[endPos.row][endPos.col].type = NodeType.END;

  // Add borders
  for(let r=0; r<GRID_ROWS; r++) {
      newGrid[r][0].isWall = true;
      newGrid[r][0].type = NodeType.WALL;
      newGrid[r][GRID_COLS-1].isWall = true;
      newGrid[r][GRID_COLS-1].type = NodeType.WALL;
  }
  for(let c=0; c<GRID_COLS; c++) {
      newGrid[0][c].isWall = true;
      newGrid[0][c].type = NodeType.WALL;
      newGrid[GRID_ROWS-1][c].isWall = true;
      newGrid[GRID_ROWS-1][c].type = NodeType.WALL;
  }

  // Helper to convert pos object to node for isSafe check
  const startNode = newGrid[startPos.row][startPos.col];
  const endNode = newGrid[endPos.row][endPos.col];

  divide(newGrid, 1, GRID_ROWS - 2, 1, GRID_COLS - 2, startNode, endNode);
  
  // Ensure start and end are not walls (redundant safety)
  newGrid[startPos.row][startPos.col].isWall = false;
  newGrid[startPos.row][startPos.col].type = NodeType.START;
  newGrid[endPos.row][endPos.col].isWall = false;
  newGrid[endPos.row][endPos.col].type = NodeType.END;

  return newGrid;
};

const divide = (
  grid: GridNode[][],
  rowStart: number,
  rowEnd: number,
  colStart: number,
  colEnd: number,
  startNode: GridNode,
  endNode: GridNode
) => {
  if (rowEnd - rowStart < 2 || colEnd - colStart < 2) return;

  // Choose orientation
  const height = rowEnd - rowStart;
  const width = colEnd - colStart;
  const isHorizontal = width < height ? true : width > height ? false : Math.random() < 0.5;

  if (isHorizontal) {
    // Horizontal Wall
    const validRows = [];
    for (let i = rowStart + 1; i < rowEnd; i += 2) validRows.push(i);
    if (validRows.length === 0) return;
    
    const wallRow = validRows[getRand(0, validRows.length - 1)];
    
    // Draw Wall
    for (let c = colStart; c <= colEnd; c++) {
      if (isSafe(wallRow, c, startNode, endNode)) {
          grid[wallRow][c].isWall = true;
          grid[wallRow][c].type = NodeType.WALL;
      }
    }

    // Punch Hole
    const validHoles = [];
    for (let c = colStart; c <= colEnd; c += 2) validHoles.push(c);
    // Ensure we have a hole if possible, otherwise just pick random
    const holeCol = validHoles.length > 0 ? validHoles[getRand(0, validHoles.length - 1)] : getRand(colStart, colEnd);
    
    grid[wallRow][holeCol].isWall = false;
    grid[wallRow][holeCol].type = NodeType.EMPTY;

    divide(grid, rowStart, wallRow - 1, colStart, colEnd, startNode, endNode);
    divide(grid, wallRow + 1, rowEnd, colStart, colEnd, startNode, endNode);

  } else {
    // Vertical Wall
    const validCols = [];
    for (let i = colStart + 1; i < colEnd; i += 2) validCols.push(i);
    if (validCols.length === 0) return;

    const wallCol = validCols[getRand(0, validCols.length - 1)];

    // Draw Wall
    for (let r = rowStart; r <= rowEnd; r++) {
       if (isSafe(r, wallCol, startNode, endNode)) {
          grid[r][wallCol].isWall = true;
          grid[r][wallCol].type = NodeType.WALL;
       }
    }

    // Punch Hole
    const validHoles = [];
    for (let r = rowStart; r <= rowEnd; r += 2) validHoles.push(r);
    const holeRow = validHoles.length > 0 ? validHoles[getRand(0, validHoles.length - 1)] : getRand(rowStart, rowEnd);

    grid[holeRow][wallCol].isWall = false;
    grid[holeRow][wallCol].type = NodeType.EMPTY;

    divide(grid, rowStart, rowEnd, colStart, wallCol - 1, startNode, endNode);
    divide(grid, rowStart, rowEnd, wallCol + 1, colEnd, startNode, endNode);
  }
};

const isSafe = (r: number, c: number, start: GridNode, end: GridNode) => {
  if (r === start.row && c === start.col) return false;
  if (r === end.row && c === end.col) return false;
  return true;
};