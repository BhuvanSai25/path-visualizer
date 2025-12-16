import React, { useEffect, useRef, useState } from 'react';
import { fetchOSMGraph, findNearestNode } from '../services/osm';
import { runGraphAlgo } from '../services/graphPathfinding';
import { AlgorithmType, MapNode, LeafletL } from '../types';
import { getDistanceKm } from '../services/utils';

// Declare Leaflet globally with strict types
declare const L: LeafletL;

interface RealMapProps {
  onStatsUpdate: (stats: { distance: string; duration: string; start: string; end: string } | null) => void;
  searchQuery: { type: 'start' | 'end', query: string } | null;
  selectedAlgo: AlgorithmType;
  triggerVisualize: boolean;
  setTriggerVisualize: (val: boolean) => void;
  triggerReset: boolean;
  setTriggerReset: (val: boolean) => void;
  triggerClearPath: boolean;
  setTriggerClearPath: (val: boolean) => void;
}

const RealMap: React.FC<RealMapProps> = ({ 
  onStatsUpdate, 
  searchQuery, 
  selectedAlgo,
  triggerVisualize,
  setTriggerVisualize,
  triggerReset,
  setTriggerReset,
  triggerClearPath,
  setTriggerClearPath
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null); // Keeping generic for internal leaflet instance due to complex type
  const startMarkerRef = useRef<any>(null);
  const endMarkerRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null); // Still used for drawing the final visualization path
  const visualizationLayerRef = useRef<any>(null);

  const [startPos, setStartPos] = useState<{lat: number, lng: number} | null>(null);
  const [endPos, setEndPos] = useState<{lat: number, lng: number} | null>(null);
  const [isVisualizing, setIsVisualizing] = useState(false);
  const [visualizeMessage, setVisualizeMessage] = useState('');

  // Algo Colors
  const getAlgoColor = (algo: AlgorithmType) => {
      switch(algo) {
          case AlgorithmType.DIJKSTRA: return '#3b82f6'; // Blue
          case AlgorithmType.A_STAR: return '#10b981'; // Emerald
          case AlgorithmType.BFS: return '#a855f7'; // Purple
          case AlgorithmType.DFS: return '#ec4899'; // Pink
          case AlgorithmType.GREEDY: return '#f97316'; // Orange
          default: return '#6366f1'; // Indigo
      }
  };

  // Initialize Map
  useEffect(() => {
    if (!mapRef.current) return;
    if (mapInstanceRef.current) return;

    // Default view: London
    const map = L.map(mapRef.current).setView([51.505, -0.09], 13);
    mapInstanceRef.current = map;

    // Dark Mode Tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 20
    }).addTo(map);

    // Layer Group for Visualization Nodes
    const vizLayer = L.layerGroup().addTo(map);
    visualizationLayerRef.current = vizLayer;

    // Click handler
    map.on('click', (e: any) => {
      const { lat, lng } = e.latlng;
      handleMapClick(lat, lng);
    });

    // Cleanup
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Handle Search Queries
  useEffect(() => {
    if (!searchQuery) return;
    
    const geocode = async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery.query)}&limit=1`);
        
        if (!response.ok) throw new Error("Geocoding service error");
        
        const data = await response.json();
        
        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);
          
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([lat, lng], 13);
          }
          
          if (searchQuery.type === 'start') {
            updateMarker('start', lat, lng, data[0].display_name.split(',')[0]);
          } else {
            updateMarker('end', lat, lng, data[0].display_name.split(',')[0]);
          }
        } else {
            alert("Location not found.");
        }
      } catch (error) {
        console.error("Geocoding failed", error);
        alert("Geocoding failed. Please try a different search term.");
      }
    };
    geocode();
  }, [searchQuery]);

  // Handle Triggers
  useEffect(() => {
    if (triggerVisualize && startPos && endPos) {
      handleVisualizeAlgo();
      setTriggerVisualize(false);
    } else if (triggerVisualize && (!startPos || !endPos)) {
      alert("Please select both Start and Destination points first.");
      setTriggerVisualize(false);
    }
  }, [triggerVisualize, startPos, endPos]);

  useEffect(() => {
    if (triggerClearPath) {
      if (routeLayerRef.current) routeLayerRef.current.remove();
      if (visualizationLayerRef.current) visualizationLayerRef.current.clearLayers();
      onStatsUpdate(null);
      setTriggerClearPath(false);
    }
  }, [triggerClearPath]);

  useEffect(() => {
    if (triggerReset) {
      setStartPos(null);
      setEndPos(null);
      if (startMarkerRef.current) startMarkerRef.current.remove();
      if (endMarkerRef.current) endMarkerRef.current.remove();
      if (routeLayerRef.current) routeLayerRef.current.remove();
      if (visualizationLayerRef.current) visualizationLayerRef.current.clearLayers();
      onStatsUpdate(null);
      setTriggerReset(false);
    }
  }, [triggerReset]);


  const updateMarker = (type: 'start' | 'end', lat: number, lng: number, label: string = '') => {
    if (!mapInstanceRef.current) return;

    const customIcon = L.divIcon({
      className: 'custom-div-icon',
      html: `<div style="background-color: ${type === 'start' ? '#10b981' : '#f43f5e'}; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px ${type === 'start' ? '#10b981' : '#f43f5e'};"></div>`,
      iconSize: [12, 12],
      iconAnchor: [6, 6]
    });

    if (type === 'start') {
      if (startMarkerRef.current) startMarkerRef.current.remove();
      startMarkerRef.current = L.marker([lat, lng], { icon: customIcon }).addTo(mapInstanceRef.current);
      setStartPos({ lat, lng });
    } else {
      if (endMarkerRef.current) endMarkerRef.current.remove();
      endMarkerRef.current = L.marker([lat, lng], { icon: customIcon }).addTo(mapInstanceRef.current);
      setEndPos({ lat, lng });
    }

    if ((type === 'start' && endPos) || (type === 'end' && startPos)) {
       const bounds = L.latLngBounds(
          [lat, lng],
          type === 'start' ? [endPos!.lat, endPos!.lng] : [startPos!.lat, startPos!.lng]
       );
       mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  const handleMapClick = (lat: number, lng: number) => {
    if (!startPos) {
      updateMarker('start', lat, lng);
    } else if (!endPos) {
      updateMarker('end', lat, lng);
    } else {
      updateMarker('start', lat, lng);
      if (endMarkerRef.current) endMarkerRef.current.remove();
      if (routeLayerRef.current) routeLayerRef.current.remove();
      if (visualizationLayerRef.current) visualizationLayerRef.current.clearLayers();
      setEndPos(null);
      setStartPos({ lat, lng });
    }
  };

  // --- CUSTOM GRAPH VISUALIZATION (Interactive) ---
  const handleVisualizeAlgo = async () => {
    if (!startPos || !endPos || !mapInstanceRef.current) return;
    
    const dist = getDistanceKm(startPos.lat, startPos.lng, endPos.lat, endPos.lng);
    
    // Increased limit to 15km as requested
    if (dist > 15) {
        alert(`Distance (${dist.toFixed(1)} km) is too large for client-side graph visualization. Please choose points closer together (< 15km).`);
        return;
    }

    if (mapInstanceRef.current) {
        const bounds = L.latLngBounds([startPos.lat, startPos.lng], [endPos.lat, endPos.lng]);
        mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
    }

    setIsVisualizing(true);
    setVisualizeMessage('Fetching Road Graph...');
    if (visualizationLayerRef.current) visualizationLayerRef.current.clearLayers();
    if (routeLayerRef.current) routeLayerRef.current.remove();

    const padding = 0.005; 
    const minLat = Math.min(startPos.lat, endPos.lat) - padding;
    const maxLat = Math.max(startPos.lat, endPos.lat) + padding;
    const minLon = Math.min(startPos.lng, endPos.lng) - padding;
    const maxLon = Math.max(startPos.lng, endPos.lng) + padding;

    try {
        const graphNodes = await fetchOSMGraph(minLat, minLon, maxLat, maxLon);
        
        if (!mapInstanceRef.current) {
             setIsVisualizing(false);
             return;
        }

        if (graphNodes.size === 0) {
            alert("No roads found in this area (or server error).");
            setIsVisualizing(false);
            setVisualizeMessage('');
            return;
        }

        setVisualizeMessage(`Building Graph (${graphNodes.size} nodes)...`);

        const startGraphNode = findNearestNode(graphNodes, startPos.lat, startPos.lng);
        const endGraphNode = findNearestNode(graphNodes, endPos.lat, endPos.lng);

        if (!startGraphNode || !endGraphNode) {
             alert("Could not snap points to road network.");
             setIsVisualizing(false);
             setVisualizeMessage('');
             return;
        }

        setVisualizeMessage(`Running ${selectedAlgo}...`);
        await new Promise(r => setTimeout(r, 100));

        if (!mapInstanceRef.current) return;

        const { visited, path } = runGraphAlgo(graphNodes, startGraphNode.id, endGraphNode.id, selectedAlgo);
        
        if (path.length === 0 && visited.length > 0) {
             alert("No path found between these points on the fetched graph.");
        }

        setVisualizeMessage(`Animating...`);
        
        // Dynamic batch size for smoother animation on large graphs
        const BATCH_SIZE = Math.max(20, Math.floor(visited.length / 200)); 
        const algoColor = getAlgoColor(selectedAlgo);
        
        for (let i = 0; i < visited.length; i+=BATCH_SIZE) {
            if (!mapInstanceRef.current) {
                setIsVisualizing(false);
                return;
            }

            const batch = visited.slice(i, i + BATCH_SIZE);
            batch.forEach(node => {
                 L.circleMarker([node.lat, node.lon], {
                    radius: 2,
                    color: algoColor,
                    fillColor: algoColor,
                    fillOpacity: 0.6,
                    weight: 0
                 }).addTo(visualizationLayerRef.current);
            });
            await new Promise(r => setTimeout(r, 10)); 
        }

        if (path.length > 0 && mapInstanceRef.current) {
            const coords: [number, number][] = path.map(n => [n.lat, n.lon]);
            const polyline = L.polyline(coords, {
                color: '#f59e0b', // Amber
                weight: 5,
                opacity: 0.9
            }).addTo(visualizationLayerRef.current);
            
            // Calculate distance manually iterating the path for accuracy across all algos (BFS, DFS, etc.)
            let totalDistanceKm = 0;
            for(let i=0; i<path.length-1; i++) {
                 totalDistanceKm += getDistanceKm(path[i].lat, path[i].lon, path[i+1].lat, path[i+1].lon);
            }

            const distDisplay = totalDistanceKm.toFixed(2);
            
            // Rough estimate: 30km/h urban speed = 0.5 km/min
            const timeEstimateMin = Math.round(totalDistanceKm / 0.5); 
            const durDisplay = timeEstimateMin < 1 ? "< 1 min" : `~${timeEstimateMin} min`;

            onStatsUpdate({
                distance: `${distDisplay} km`,
                duration: durDisplay,
                start: `Node ${startGraphNode.id}`,
                end: `Node ${endGraphNode.id}`
            });
        }

        setIsVisualizing(false);
        setVisualizeMessage('');

    } catch (e) {
        console.error(e);
        if (mapInstanceRef.current) {
            alert("Error: " + (e as Error).message);
        }
        setIsVisualizing(false);
        setVisualizeMessage('');
    }
  };

  return (
    <div className="w-full h-full relative">
       <div ref={mapRef} className="w-full h-full z-0" />
       
       {(!startPos || !endPos) && !isVisualizing && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-slate-900/80 backdrop-blur px-4 py-2 rounded-full border border-slate-700 z-[1000] text-sm text-slate-200 pointer-events-none">
             {!startPos ? "Please enter the SOURCE" : "Please enter the DESTINATION"}
          </div>
       )}
       
       {isVisualizing && (
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-indigo-600/90 backdrop-blur px-6 py-3 rounded-lg border border-indigo-400 z-[1000] text-sm font-bold text-white shadow-xl animate-pulse">
             {visualizeMessage}
          </div>
       )}
    </div>
  );
};

export default RealMap;