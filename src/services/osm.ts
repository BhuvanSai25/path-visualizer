import { MapNode, OSMElement } from "../types";
import { getDistanceKm } from "./utils";

// List of available Overpass API instances to try in order
const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter' 
];

export const fetchOSMGraph = async (minLat: number, minLon: number, maxLat: number, maxLon: number) => {
  // 1. Input Validation
  if (isNaN(minLat) || isNaN(minLon) || isNaN(maxLat) || isNaN(maxLon)) {
      throw new Error("Invalid coordinates for graph fetch.");
  }

  // Overpass QL query: Get all ways that are highways (roads) in the bounding box.
  // [timeout:45] increased to handle 504 Gateway Timeouts better.
  const query = `
    [out:json][timeout:45];
    (
      way["highway"](${minLat},${minLon},${maxLat},${maxLon});
    );
    (._;>;);
    out body;
  `;

  let lastError: any = null;

  // 2. Try endpoints sequentially (Fallback mechanism)
  for (const baseUrl of OVERPASS_ENDPOINTS) {
      try {
          const url = `${baseUrl}?data=${encodeURIComponent(query)}`;
          
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 45000); // 45s strict client timeout

          const response = await fetch(url, { signal: controller.signal });
          clearTimeout(timeoutId);
          
          if (!response.ok) {
              if (response.status === 429) throw new Error("Rate limit exceeded");
              if (response.status === 504) throw new Error("Gateway Timeout (Server Busy)");
              throw new Error(`HTTP ${response.status} ${response.statusText}`);
          }

          const text = await response.text();
          
          // Check if response is actually JSON. Overpass returns HTML on certain error pages.
          if (text.trim().startsWith('<') || !text.trim().startsWith('{')) {
              throw new Error("Received HTML/XML instead of JSON. Server might be overloaded.");
          }

          const data = JSON.parse(text);
          return buildGraphFromOSM(data.elements);

      } catch (error: any) {
          console.warn(`Fetch failed for ${baseUrl}:`, error.message);
          lastError = error;
          // Continue to next endpoint in the loop
      }
  }

  // If all endpoints failed
  throw lastError || new Error("All Overpass API servers are currently unreachable.");
};

const buildGraphFromOSM = (elements: OSMElement[]): Map<string, MapNode> => {
    const nodes = new Map<string, MapNode>();
    const ways: OSMElement[] = [];

    if (!elements) return nodes;

    // 1. Parse Nodes
    elements.forEach(el => {
        if (el.type === 'node') {
            nodes.set(el.id.toString(), {
                id: el.id.toString(),
                lat: el.lat!,
                lon: el.lon!,
                neighbors: [],
                distance: Infinity,
                fCost: Infinity,
                gCost: Infinity,
                hCost: Infinity,
                visited: false,
                previous: null
            });
        } else if (el.type === 'way') {
            ways.push(el);
        }
    });

    // 2. Parse Ways to Edges
    ways.forEach(way => {
        const wayNodes = way.nodes;
        if (!wayNodes) return;
        
        // Connect sequential nodes
        for (let i = 0; i < wayNodes.length - 1; i++) {
            const idA = wayNodes[i].toString();
            const idB = wayNodes[i+1].toString();

            const nodeA = nodes.get(idA);
            const nodeB = nodes.get(idB);

            if (nodeA && nodeB) {
                const dist = getDistanceKm(nodeA.lat, nodeA.lon, nodeB.lat, nodeB.lon);
                
                nodeA.neighbors.push({ node: nodeB, weight: dist });
                // Assuming bidirectional for visualization simplicity
                nodeB.neighbors.push({ node: nodeA, weight: dist });
            }
        }
    });

    return nodes;
};

export const findNearestNode = (nodes: Map<string, MapNode>, lat: number, lng: number): MapNode | null => {
    let nearest: MapNode | null = null;
    let minDist = Infinity;

    for (const node of nodes.values()) {
        const dist = getDistanceKm(lat, lng, node.lat, node.lon);
        if (dist < minDist) {
            minDist = dist;
            nearest = node;
        }
    }
    return nearest;
};
