import { GridNode } from '../types';
import { MinHeap, Queue } from './dataStructures';

// --- HELPER FUNCTIONS ---

const getNeighbors = (node: GridNode, grid: GridNode[][]): GridNode[] => {
  const neighbors: GridNode[] = [];
  const { row, col } = node;
  const numRows = grid.length;
  const numCols = grid[0].length;

  // Up
  if (row > 0) {
    const n = grid[row - 1][col];
    if (!n.isVisited && !n.isWall) neighbors.push(n);
  }
  // Down
  if (row < numRows - 1) {
    const n = grid[row + 1][col];
    if (!n.isVisited && !n.isWall) neighbors.push(n);
  }
  // Left
  if (col > 0) {
    const n = grid[row][col - 1];
    if (!n.isVisited && !n.isWall) neighbors.push(n);
  }
  // Right
  if (col < numCols - 1) {
    const n = grid[row][col + 1];
    if (!n.isVisited && !n.isWall) neighbors.push(n);
  }

  return neighbors;
};

const getRawNeighbors = (node: GridNode, grid: GridNode[][]): GridNode[] => {
  const neighbors: GridNode[] = [];
  const { row, col } = node;
  const numRows = grid.length;
  const numCols = grid[0].length;

  if (row > 0) neighbors.push(grid[row - 1][col]);
  if (row < numRows - 1) neighbors.push(grid[row + 1][col]);
  if (col > 0) neighbors.push(grid[row][col - 1]);
  if (col < numCols - 1) neighbors.push(grid[row][col + 1]);
  
  return neighbors;
};

const calculateHeuristic = (nodeA: GridNode, nodeB: GridNode): number => {
  return Math.abs(nodeA.row - nodeB.row) + Math.abs(nodeA.col - nodeB.col);
};

// --- ALGORITHMS ---

export const dijkstra = (grid: GridNode[][], startNode: GridNode, endNode: GridNode): GridNode[] => {
  const visitedNodesInOrder: GridNode[] = [];
  startNode.distance = 0;
  const minHeap = new MinHeap<GridNode>((node) => node.distance);
  minHeap.push(startNode);
  while (!minHeap.isEmpty()) {
    const closestNode = minHeap.pop();
    if (!closestNode || closestNode.distance === Infinity) return visitedNodesInOrder;
    if (closestNode.isVisited) continue;
    if (closestNode.isWall) continue;
    closestNode.isVisited = true;
    visitedNodesInOrder.push(closestNode);
    if (closestNode === endNode) return visitedNodesInOrder;
    const neighbors = getNeighbors(closestNode, grid);
    for (const neighbor of neighbors) {
      const newDistance = closestNode.distance + 1;
      if (newDistance < neighbor.distance) {
        neighbor.distance = newDistance;
        neighbor.previousNode = closestNode;
        minHeap.push(neighbor);
      }
    }
  }
  return visitedNodesInOrder;
};

export const aStar = (grid: GridNode[][], startNode: GridNode, endNode: GridNode): GridNode[] => {
  const visitedNodesInOrder: GridNode[] = [];
  startNode.gCost = 0;
  startNode.hCost = calculateHeuristic(startNode, endNode);
  startNode.fCost = startNode.gCost + startNode.hCost;
  const openSet = new MinHeap<GridNode>((node) => node.fCost); 
  openSet.push(startNode);
  while (!openSet.isEmpty()) {
    const currentNode = openSet.pop();
    if (!currentNode || currentNode.isVisited) continue;
    currentNode.isVisited = true;
    visitedNodesInOrder.push(currentNode);
    if (currentNode === endNode) return visitedNodesInOrder;
    const neighbors = getNeighbors(currentNode, grid);
    for (const neighbor of neighbors) {
      const tentativeGCost = currentNode.gCost + 1;
      if (tentativeGCost < neighbor.gCost) {
          neighbor.previousNode = currentNode;
          neighbor.gCost = tentativeGCost;
          neighbor.hCost = calculateHeuristic(neighbor, endNode);
          neighbor.fCost = neighbor.gCost + neighbor.hCost;
          openSet.push(neighbor);
      }
    }
  }
  return visitedNodesInOrder;
};

export const bfs = (grid: GridNode[][], startNode: GridNode, endNode: GridNode): GridNode[] => {
  const visitedNodesInOrder: GridNode[] = [];
  const queue = new Queue<GridNode>();
  queue.enqueue(startNode);
  startNode.isVisited = true;
  while (!queue.isEmpty()) {
    const currentNode = queue.dequeue();
    if (!currentNode) break;
    visitedNodesInOrder.push(currentNode);
    if (currentNode === endNode) return visitedNodesInOrder;
    const neighbors = getNeighbors(currentNode, grid);
    for (const neighbor of neighbors) {
        neighbor.isVisited = true;
        neighbor.previousNode = currentNode;
        queue.enqueue(neighbor);
    }
  }
  return visitedNodesInOrder;
};

export const dfs = (grid: GridNode[][], startNode: GridNode, endNode: GridNode): GridNode[] => {
  const visitedNodesInOrder: GridNode[] = [];
  const stack: GridNode[] = [startNode];
  while (stack.length > 0) {
    const currentNode = stack.pop();
    if (!currentNode) break;
    if (!currentNode.isVisited) {
      currentNode.isVisited = true;
      visitedNodesInOrder.push(currentNode);
      if (currentNode === endNode) return visitedNodesInOrder;
      const neighbors = getNeighbors(currentNode, grid);
      for (const neighbor of neighbors) {
         neighbor.previousNode = currentNode;
         stack.push(neighbor);
      }
    }
  }
  return visitedNodesInOrder;
};

export const greedyBestFirst = (grid: GridNode[][], startNode: GridNode, endNode: GridNode): GridNode[] => {
    const visitedNodesInOrder: GridNode[] = [];
    const openSet = new MinHeap<GridNode>((node) => node.hCost);
    openSet.push(startNode);
    while (!openSet.isEmpty()) {
        const currentNode = openSet.pop();
        if (!currentNode || currentNode.isVisited) continue;
        currentNode.isVisited = true;
        visitedNodesInOrder.push(currentNode);
        if (currentNode === endNode) return visitedNodesInOrder;
        const neighbors = getNeighbors(currentNode, grid);
        for (const neighbor of neighbors) {
            neighbor.hCost = calculateHeuristic(neighbor, endNode);
            neighbor.previousNode = currentNode;
            openSet.push(neighbor);
        }
    }
    return visitedNodesInOrder;
};

export const bidirectionalBFS = (grid: GridNode[][], startNode: GridNode, endNode: GridNode): { visited: GridNode[], path: GridNode[] } => {
  const visitedNodesInOrder: GridNode[] = [];
  const startQueue = new Queue<GridNode>();
  const endQueue = new Queue<GridNode>();
  startQueue.enqueue(startNode);
  endQueue.enqueue(endNode);
  const startVisited = new Set<GridNode>();
  const endVisited = new Set<GridNode>();
  startVisited.add(startNode);
  endVisited.add(endNode);
  const endParents = new Map<GridNode, GridNode>();

  const reconstructBidirectionalPath = (meetingNode: GridNode, endParents: Map<GridNode, GridNode>): GridNode[] => {
    const path: GridNode[] = [];
    let curr: GridNode | null = meetingNode;
    while (curr !== null) { path.unshift(curr); curr = curr.previousNode; }
    let currEnd = endParents.get(meetingNode);
    while (currEnd) { path.push(currEnd); currEnd = endParents.get(currEnd); }
    return path;
  };

  while (!startQueue.isEmpty() && !endQueue.isEmpty()) {
    if (!startQueue.isEmpty()) {
      const currStart = startQueue.dequeue()!;
      visitedNodesInOrder.push(currStart);
      if (endVisited.has(currStart)) return { visited: visitedNodesInOrder, path: reconstructBidirectionalPath(currStart, endParents) };
      const rawNeighbors = getRawNeighbors(currStart, grid);
      for (const neighbor of rawNeighbors) {
        if (!startVisited.has(neighbor) && !neighbor.isWall) {
          startVisited.add(neighbor);
          neighbor.previousNode = currStart;
          startQueue.enqueue(neighbor);
        }
      }
    }
    if (!endQueue.isEmpty()) {
      const currEnd = endQueue.dequeue()!;
      visitedNodesInOrder.push(currEnd);
      if (startVisited.has(currEnd)) return { visited: visitedNodesInOrder, path: reconstructBidirectionalPath(currEnd, endParents) };
      const rawNeighbors = getRawNeighbors(currEnd, grid);
      for (const neighbor of rawNeighbors) {
        if (!endVisited.has(neighbor) && !neighbor.isWall) {
          endVisited.add(neighbor);
          endParents.set(neighbor, currEnd);
          endQueue.enqueue(neighbor);
        }
      }
    }
  }
  return { visited: visitedNodesInOrder, path: [] };
};

export const bellmanFord = (grid: GridNode[][], startNode: GridNode, endNode: GridNode): GridNode[] => {
  const visitedNodesInOrder: GridNode[] = [];
  const queue = new Queue<GridNode>();
  queue.enqueue(startNode);
  const inQueue = new Set<GridNode>();
  startNode.distance = 0;
  inQueue.add(startNode);
  while (!queue.isEmpty()) {
    const currentNode = queue.dequeue()!;
    inQueue.delete(currentNode);
    visitedNodesInOrder.push(currentNode);
    if (currentNode === endNode) return visitedNodesInOrder;
    const neighbors = getRawNeighbors(currentNode, grid);
    for (const neighbor of neighbors) {
      if (neighbor.isWall) continue;
      const newDist = currentNode.distance + 1;
      if (newDist < neighbor.distance) {
        neighbor.distance = newDist;
        neighbor.previousNode = currentNode;
        if (!inQueue.has(neighbor)) {
          queue.enqueue(neighbor);
          inQueue.add(neighbor);
        }
      }
    }
  }
  return visitedNodesInOrder;
};

export const getNodesInShortestPathOrder = (finishNode: GridNode): GridNode[] => {
  const nodesInShortestPathOrder: GridNode[] = [];
  let currentNode: GridNode | null = finishNode;
  while (currentNode !== null) { nodesInShortestPathOrder.unshift(currentNode); currentNode = currentNode.previousNode; }
  return nodesInShortestPathOrder;
};
