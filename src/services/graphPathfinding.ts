import { AlgorithmType, MapNode } from "../types";
import { MinHeap, Queue } from "./dataStructures";
import { getDistanceKm } from "./utils";

// Fisher-Yates shuffle
const shuffleArray = (array: any[]) => {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

export const runGraphAlgo = (nodes: Map<string, MapNode>, startId: string, endId: string, algo: AlgorithmType) => {
  const startNode = nodes.get(startId); const endNode = nodes.get(endId);
  if (!startNode || !endNode) return { visited: [], path: [] };
  nodes.forEach(node => { node.distance = Infinity; node.fCost = Infinity; node.gCost = Infinity; node.hCost = Infinity; node.visited = false; node.previous = null; });
  
  // Switch Algorithms
  switch (algo) {
    case AlgorithmType.DIJKSTRA:
      return dijkstraGraph(startNode, endNode);
    case AlgorithmType.A_STAR:
      return aStarGraph(startNode, endNode);
    case AlgorithmType.GREEDY:
      return greedyGraph(startNode, endNode);
    case AlgorithmType.BFS:
      return bfsGraph(startNode, endNode);
    case AlgorithmType.DFS:
      return dfsGraph(startNode, endNode);
    case AlgorithmType.BIDIRECTIONAL_BFS:
      return bidirectionalBFSGraph(startNode, endNode);
    default:
      return dijkstraGraph(startNode, endNode);
  }
};

const dijkstraGraph = (startNode: MapNode, endNode: MapNode) => {
  const visitedNodesInOrder: MapNode[] = [];
  startNode.distance = 0;
  const minHeap = new MinHeap<MapNode>((node) => node.distance);
  minHeap.push(startNode);
  while (!minHeap.isEmpty()) {
    const currentNode = minHeap.pop();
    if (!currentNode || currentNode.visited) continue;
    currentNode.visited = true;
    visitedNodesInOrder.push(currentNode);
    if (currentNode === endNode) break;
    for (const neighbor of currentNode.neighbors) {
      const neighborNode = neighbor.node;
      const newDist = currentNode.distance + neighbor.weight;
      if (newDist < neighborNode.distance) {
        neighborNode.distance = newDist;
        neighborNode.previous = currentNode;
        minHeap.push(neighborNode);
      }
    }
  }
  return { visited: visitedNodesInOrder, path: getPath(endNode) };
};

const aStarGraph = (startNode: MapNode, endNode: MapNode) => {
  const visitedNodesInOrder: MapNode[] = [];
  startNode.gCost = 0;
  startNode.hCost = getDistanceKm(startNode.lat, startNode.lon, endNode.lat, endNode.lon);
  startNode.fCost = startNode.hCost;
  const openSet = new MinHeap<MapNode>((node) => node.fCost);
  openSet.push(startNode);
  while (!openSet.isEmpty()) {
    const currentNode = openSet.pop();
    if (!currentNode || currentNode.visited) continue;
    currentNode.visited = true;
    visitedNodesInOrder.push(currentNode);
    if (currentNode === endNode) break;
    for (const neighbor of currentNode.neighbors) {
      const neighborNode = neighbor.node;
      const tentativeGCost = currentNode.gCost + neighbor.weight;
      if (tentativeGCost < neighborNode.gCost) {
        neighborNode.previous = currentNode;
        neighborNode.gCost = tentativeGCost;
        neighborNode.hCost = getDistanceKm(neighborNode.lat, neighborNode.lon, endNode.lat, endNode.lon);
        neighborNode.fCost = neighborNode.gCost + neighborNode.hCost;
        openSet.push(neighborNode);
      }
    }
  }
  return { visited: visitedNodesInOrder, path: getPath(endNode) };
};

const greedyGraph = (startNode: MapNode, endNode: MapNode) => {
    const visitedNodesInOrder: MapNode[] = [];
    startNode.hCost = getDistanceKm(startNode.lat, startNode.lon, endNode.lat, endNode.lon);
    const openSet = new MinHeap<MapNode>((node) => node.hCost);
    openSet.push(startNode);
    while (!openSet.isEmpty()) {
        const currentNode = openSet.pop();
        if (!currentNode || currentNode.visited) continue;
        currentNode.visited = true;
        visitedNodesInOrder.push(currentNode);
        if (currentNode === endNode) break;
        for (const neighbor of currentNode.neighbors) {
            const neighborNode = neighbor.node;
            if (!neighborNode.visited) {
                neighborNode.hCost = getDistanceKm(neighborNode.lat, neighborNode.lon, endNode.lat, endNode.lon);
                neighborNode.previous = currentNode;
                openSet.push(neighborNode);
            }
        }
    }
    return { visited: visitedNodesInOrder, path: getPath(endNode) };
}

const bfsGraph = (startNode: MapNode, endNode: MapNode) => {
    const visitedNodesInOrder: MapNode[] = [];
    const queue = new Queue<MapNode>();
    startNode.visited = true;
    queue.enqueue(startNode);
    while(!queue.isEmpty()) {
        const currentNode = queue.dequeue();
        if (!currentNode) break;
        visitedNodesInOrder.push(currentNode);
        if (currentNode === endNode) break;
        for (const neighbor of currentNode.neighbors) {
            const neighborNode = neighbor.node;
            if (!neighborNode.visited) {
                neighborNode.visited = true;
                neighborNode.previous = currentNode;
                neighborNode.distance = currentNode.distance + 1;
                queue.enqueue(neighborNode);
            }
        }
    }
    return { visited: visitedNodesInOrder, path: getPath(endNode) };
};

const dfsGraph = (startNode: MapNode, endNode: MapNode) => {
    const visitedNodesInOrder: MapNode[] = [];
    const stack: MapNode[] = [startNode];
    while(stack.length > 0) {
        const currentNode = stack.pop();
        if (!currentNode) break;
        if (!currentNode.visited) {
            currentNode.visited = true;
            visitedNodesInOrder.push(currentNode);
            if (currentNode === endNode) break;
            const neighbors = [...currentNode.neighbors];
            shuffleArray(neighbors);
            for (const neighbor of neighbors) {
                 const neighborNode = neighbor.node;
                 if (!neighborNode.visited) {
                     neighborNode.previous = currentNode;
                     stack.push(neighborNode);
                 }
            }
        }
    }
    return { visited: visitedNodesInOrder, path: getPath(endNode) };
};

const bidirectionalBFSGraph = (startNode: MapNode, endNode: MapNode) => {
    const visitedNodesInOrder: MapNode[] = [];
    const startQueue = new Queue<MapNode>();
    const endQueue = new Queue<MapNode>();
    startQueue.enqueue(startNode);
    endQueue.enqueue(endNode);
    const startVisited = new Set<string>();
    const endVisited = new Set<string>();
    const parentMapStart = new Map<string, MapNode>();
    const parentMapEnd = new Map<string, MapNode>();
    startVisited.add(startNode.id);
    endVisited.add(endNode.id);

    while (!startQueue.isEmpty() && !endQueue.isEmpty()) {
        if (!startQueue.isEmpty()) {
            const curr = startQueue.dequeue()!;
            visitedNodesInOrder.push(curr);
            if (endVisited.has(curr.id)) return { visited: visitedNodesInOrder, path: reconstructBiDir(curr, parentMapStart, parentMapEnd) };
            for (const neighbor of curr.neighbors) {
                const n = neighbor.node;
                if (!startVisited.has(n.id)) {
                    startVisited.add(n.id);
                    parentMapStart.set(n.id, curr);
                    startQueue.enqueue(n);
                }
            }
        }
        if (!endQueue.isEmpty()) {
            const curr = endQueue.dequeue()!;
            visitedNodesInOrder.push(curr);
            if (startVisited.has(curr.id)) return { visited: visitedNodesInOrder, path: reconstructBiDir(curr, parentMapStart, parentMapEnd) };
            for (const neighbor of curr.neighbors) {
                const n = neighbor.node;
                if (!endVisited.has(n.id)) {
                    endVisited.add(n.id);
                    parentMapEnd.set(n.id, curr);
                    endQueue.enqueue(n);
                }
            }
        }
    }
    return { visited: visitedNodesInOrder, path: [] };
};

const reconstructBiDir = (meetingNode: MapNode, parentStart: Map<string, MapNode>, parentEnd: Map<string, MapNode>) => {
    const path: MapNode[] = [];
    let curr: MapNode | undefined = meetingNode;
    while(curr) { path.unshift(curr); curr = parentStart.get(curr.id); }
    curr = parentEnd.get(meetingNode.id);
    while(curr) { path.push(curr); curr = parentEnd.get(curr.id); }
    let dist = 0;
    for(let i=0; i<path.length-1; i++) {
        const d = getDistanceKm(path[i].lat, path[i].lon, path[i+1].lat, path[i+1].lon);
        dist += d;
    }
    if(path.length > 0) path[path.length-1].distance = dist;
    return path;
};

const getPath = (endNode: MapNode): MapNode[] => {
  const path: MapNode[] = [];
  let curr: MapNode | null = endNode;
  if (!curr.previous && curr !== endNode && curr.distance === Infinity && !curr.visited) return [];
  while (curr) { path.unshift(curr); curr = curr.previous; if (path.length > 5000) break; }
  return path;
};
