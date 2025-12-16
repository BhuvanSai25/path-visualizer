import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Activity, MapPin, Navigation, Eraser, ChevronDown, ChevronUp, HelpCircle, X, Map as MapIcon, Grid3X3, Search, Eye, ArrowRight, Hand } from 'lucide-react';
import { AlgorithmType } from '../types';
import { ALGORITHM_DESCRIPTIONS, DELAY_SPEEDS } from '../constants';
import { usePathfinding } from '../context/PathfindingContext';

// Custom Logo Component
const PathLogo: React.FC<{ className?: string }> = ({ className }) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2.5" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <circle cx="5" cy="6" r="3" />
    <circle cx="5" cy="18" r="3" />
    <circle cx="19" cy="18" r="3" />
    <rect x="16" y="3" width="6" height="6" rx="1" />
    <path d="M8 6h8" />
    <path d="M5 9v6" />
    <path d="M8 18h8" />
    <path d="M9 10h2v4h2" opacity="0.8" strokeWidth="2" />
  </svg>
);

const Sidebar: React.FC = () => {
  const {
    selectedAlgo, setSelectedAlgo,
    isRunning, onRun,
    onClear, onClearPath,
    onRandomMaze,
    speed, setSpeed,
    stats,
    startPos, endPos, onPositionChange,
    mode, setMode,
    mapStats,
    onMapSearch, onMapVisualize, onMapClear, onMapReset
  } = usePathfinding();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [helpMode, setHelpMode] = useState<'MENU' | 'GRID' | 'MAP'>('MENU');
  
  // Map Search State
  const [startSearch, setStartSearch] = useState('');
  const [endSearch, setEndSearch] = useState('');
  const [startSuggestions, setStartSuggestions] = useState<any[]>([]);
  const [endSuggestions, setEndSuggestions] = useState<any[]>([]);
  const [showStartSuggestions, setShowStartSuggestions] = useState(false);
  const [showEndSuggestions, setShowEndSuggestions] = useState(false);

  const startDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const endDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- Search Autocomplete Logic ---
  const fetchSuggestions = async (query: string, setSuggestions: (data: any[]) => void) => {
    if (!query || query.length < 3) {
        setSuggestions([]);
        return;
    }
    try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`);
        if (res.ok) {
            const data = await res.json();
            setSuggestions(data);
        }
    } catch (e) {
        console.error("Autocomplete fetch error", e);
    }
  };

  useEffect(() => {
    if (startDebounceRef.current) clearTimeout(startDebounceRef.current);
    if (startSearch.length >= 3) {
        startDebounceRef.current = setTimeout(() => fetchSuggestions(startSearch, setStartSuggestions), 500);
    } else {
        setStartSuggestions([]);
    }
  }, [startSearch]);

  useEffect(() => {
    if (endDebounceRef.current) clearTimeout(endDebounceRef.current);
    if (endSearch.length >= 3) {
        endDebounceRef.current = setTimeout(() => fetchSuggestions(endSearch, setEndSuggestions), 500);
    } else {
        setEndSuggestions([]);
    }
  }, [endSearch]);

  const handleSelectSuggestion = (type: 'start' | 'end', item: any) => {
      // const displayName = item.display_name.split(',')[0]; 
      if (type === 'start') {
          setStartSearch(item.display_name); // Show full name in input
          setShowStartSuggestions(false);
          onMapSearch('start', item.display_name);
      } else {
          setEndSearch(item.display_name);
          setShowEndSuggestions(false);
          onMapSearch('end', item.display_name);
      }
  };

  const handleSearchSubmit = (type: 'start' | 'end') => {
    const query = type === 'start' ? startSearch : endSearch;
    if (query.trim()) onMapSearch(type, query);
    if (type === 'start') setShowStartSuggestions(false);
    else setShowEndSuggestions(false);
  };

  const handleInternalReset = () => {
      setStartSearch('');
      setEndSearch('');
      onMapReset();
  };

  // --- Help Modal Logic ---
  const openHelp = () => {
    setHelpMode('MENU');
    setShowHelp(true);
  };

  return (
    <>
      <div className={`w-full md:w-96 bg-slate-900 text-slate-100 flex flex-col shadow-2xl z-20 border-r border-slate-800 transition-all duration-300
        ${isCollapsed ? 'h-16' : 'h-auto max-h-[45vh]'} md:h-full md:max-h-full`}
      >
        {/* Header */}
        <div className="p-4 md:p-6 border-b border-slate-800 flex justify-between items-center bg-slate-900 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <PathLogo className="text-indigo-500 w-6 h-6 md:w-8 md:h-8" />
              <h1 className="text-xl md:text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
                Path Visualizer
              </h1>
            </div>
            <p className="text-slate-400 text-xs hidden md:block">Interactive Algorithm Visualizer</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={openHelp}
              className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-800 transition-colors"
              title="How to use"
            >
              <HelpCircle size={22} />
            </button>
            <button 
              className="md:hidden text-slate-400 p-2"
              onClick={() => setIsCollapsed(!isCollapsed)}
            >
              {isCollapsed ? <ChevronDown /> : <ChevronUp />}
            </button>
          </div>
        </div>

        {/* Mode Toggles */}
        <div className="p-4 pb-0 flex gap-2">
          <button 
            onClick={() => setMode('GRID')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'GRID' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
          >
            <Grid3X3 size={16} /> Grid Mode
          </button>
          <button 
            onClick={() => setMode('MAP')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium transition-colors ${mode === 'MAP' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
          >
            <MapIcon size={16} /> Real Map
          </button>
        </div>

        <div className={`overflow-y-auto flex-1 p-4 md:p-6 space-y-6 md:space-y-8 ${isCollapsed ? 'hidden' : 'block'}`}>
          
           {/* Algorithm Selection */}
           <div className="space-y-2 md:space-y-3">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Algorithm</label>
              <div className="relative">
                <select
                  disabled={isRunning}
                  value={selectedAlgo}
                  onChange={(e) => setSelectedAlgo(e.target.value as AlgorithmType)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow cursor-pointer text-sm"
                >
                  {Object.values(AlgorithmType).map((algo) => (
                    <option key={algo} value={algo}>{algo}</option>
                  ))}
                </select>
                <div className="absolute right-4 top-3.5 pointer-events-none text-slate-400">▼</div>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed bg-slate-800/50 p-3 rounded border border-slate-700/50 hidden md:block">
                {ALGORITHM_DESCRIPTIONS[selectedAlgo]}
              </p>
            </div>

          {/* --- GRID MODE CONTENT --- */}
          {mode === 'GRID' && (
            <>
              {/* Coordinate Configuration */}
              <div className="space-y-2 md:space-y-3">
                 <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Coordinates</label>
                    <span className="text-[10px] text-indigo-400 bg-indigo-900/30 px-2 py-0.5 rounded-full border border-indigo-500/20 flex items-center gap-1">
                        <Hand size={10} /> Drag & Drop Enabled
                    </span>
                 </div>
                 
                 <div className="bg-slate-800/30 rounded-lg p-3 border border-slate-700/50 space-y-4">
                    {/* Start Input */}
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <MapPin size={14} className="text-emerald-500" />
                            <span className="text-xs font-medium text-slate-300">Source</span>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <span className="absolute left-2 top-1 text-[10px] text-slate-500">Row</span>
                                <input type="number" value={startPos.row} onChange={(e) => onPositionChange('start', 'row', parseInt(e.target.value))} className="w-full bg-slate-900 border border-slate-700 rounded px-2 pt-4 pb-1 text-xs text-right" />
                            </div>
                            <div className="relative flex-1">
                                <span className="absolute left-2 top-1 text-[10px] text-slate-500">Col</span>
                                <input type="number" value={startPos.col} onChange={(e) => onPositionChange('start', 'col', parseInt(e.target.value))} className="w-full bg-slate-900 border border-slate-700 rounded px-2 pt-4 pb-1 text-xs text-right" />
                            </div>
                        </div>
                    </div>

                    {/* End Input */}
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <Navigation size={14} className="text-rose-500" />
                            <span className="text-xs font-medium text-slate-300">Target</span>
                        </div>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <span className="absolute left-2 top-1 text-[10px] text-slate-500">Row</span>
                                <input type="number" value={endPos.row} onChange={(e) => onPositionChange('end', 'row', parseInt(e.target.value))} className="w-full bg-slate-900 border border-slate-700 rounded px-2 pt-4 pb-1 text-xs text-right" />
                            </div>
                            <div className="relative flex-1">
                                <span className="absolute left-2 top-1 text-[10px] text-slate-500">Col</span>
                                <input type="number" value={endPos.col} onChange={(e) => onPositionChange('end', 'col', parseInt(e.target.value))} className="w-full bg-slate-900 border border-slate-700 rounded px-2 pt-4 pb-1 text-xs text-right" />
                            </div>
                        </div>
                    </div>
                 </div>
              </div>

              {/* Controls */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500 uppercase">Speed</label>
                      <select disabled={isRunning} value={speed} onChange={(e) => setSpeed(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded text-sm px-3 py-2">
                        {Object.keys(DELAY_SPEEDS).map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                   </div>
                   <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-500 uppercase">Tools</label>
                      <button onClick={onRandomMaze} disabled={isRunning} className="w-full bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-300 rounded text-sm py-2 transition-colors">Generate Maze</button>
                   </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button onClick={onRun} disabled={isRunning} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-semibold shadow-lg transition-all ${isRunning ? 'bg-slate-700 text-slate-500 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}>
                    <Play size={18} fill="currentColor" /> {isRunning ? '...' : 'Find Path'}
                  </button>
                  <button onClick={onClearPath} disabled={isRunning} className="px-3 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 rounded-lg"><Eraser size={18} /></button>
                  <button onClick={onClear} disabled={isRunning} className="px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg"><RotateCcw size={18} /></button>
                </div>
              </div>

              {/* Results Panel */}
              <div className="bg-slate-800/50 rounded-xl p-4 md:p-6 border border-slate-700 space-y-4">
                <div className="flex items-center gap-2 mb-2"><Activity className="text-emerald-400 w-5 h-5" /><h3 className="font-semibold text-slate-200">Stats</h3></div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 text-center"><div className="text-[10px] text-slate-500 uppercase">Visited</div><div className="text-lg font-mono text-cyan-400">{stats.visited}</div></div>
                  <div className="bg-slate-900 p-2 rounded-lg border border-slate-800 text-center"><div className="text-[10px] text-slate-500 uppercase">Length</div><div className="text-lg font-mono text-amber-400">{stats.pathLength}</div></div>
                </div>
              </div>
            </>
          )}

          {/* --- REAL MAP MODE CONTENT --- */}
          {mode === 'MAP' && (
            <>
              <div className="space-y-4">
                 <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700 text-sm text-slate-300">
                    <p className="mb-2 flex items-center gap-2"><MapIcon size={16} className="text-emerald-400" /> <strong>Real-World Navigation</strong></p>
                    <p className="text-slate-400 text-xs">Use the search below to set Source and Destination points</p>
                 </div>

                 {/* Search Inputs with Autocomplete */}
                 <div className="space-y-3 relative">
                    <div className="relative z-20">
                       <MapPin size={16} className="absolute left-3 top-3 text-emerald-500" />
                       <input 
                         type="text" 
                         placeholder="Search Source..." 
                         value={startSearch}
                         onChange={(e) => {
                             setStartSearch(e.target.value);
                             setShowStartSuggestions(true);
                         }}
                         onFocus={() => setShowStartSuggestions(true)}
                         onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit('start')}
                         className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-10 py-2 text-sm focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                       />
                       <button onClick={() => handleSearchSubmit('start')} className="absolute right-2 top-2 text-slate-400 hover:text-white"><Search size={16} /></button>
                       {/* Suggestions Dropdown */}
                       {showStartSuggestions && startSuggestions.length > 0 && (
                          <ul className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-700 rounded-lg shadow-xl max-h-48 overflow-y-auto z-50">
                             {startSuggestions.map((item, idx) => (
                                 <li 
                                    key={idx}
                                    onClick={() => handleSelectSuggestion('start', item)}
                                    className="px-3 py-2 hover:bg-slate-700 cursor-pointer text-xs text-slate-300 border-b border-slate-700/50 last:border-0"
                                 >
                                    {item.display_name}
                                 </li>
                             ))}
                          </ul>
                       )}
                    </div>

                    <div className="relative z-10">
                       <Navigation size={16} className="absolute left-3 top-3 text-rose-500" />
                       <input 
                         type="text" 
                         placeholder="Search Destination..." 
                         value={endSearch}
                         onChange={(e) => {
                             setEndSearch(e.target.value);
                             setShowEndSuggestions(true);
                         }}
                         onFocus={() => setShowEndSuggestions(true)}
                         onKeyDown={(e) => e.key === 'Enter' && handleSearchSubmit('end')}
                         className="w-full bg-slate-800 border border-slate-700 rounded-lg pl-9 pr-10 py-2 text-sm focus:ring-1 focus:ring-rose-500 focus:outline-none"
                       />
                       <button onClick={() => handleSearchSubmit('end')} className="absolute right-2 top-2 text-slate-400 hover:text-white"><Search size={16} /></button>
                        {/* Suggestions Dropdown */}
                        {showEndSuggestions && endSuggestions.length > 0 && (
                          <ul className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-700 rounded-lg shadow-xl max-h-48 overflow-y-auto z-50">
                             {endSuggestions.map((item, idx) => (
                                 <li 
                                    key={idx}
                                    onClick={() => handleSelectSuggestion('end', item)}
                                    className="px-3 py-2 hover:bg-slate-700 cursor-pointer text-xs text-slate-300 border-b border-slate-700/50 last:border-0"
                                 >
                                    {item.display_name}
                                 </li>
                             ))}
                          </ul>
                       )}
                    </div>
                 </div>

                 {/* Action Button */}
                 <div className="flex gap-2">
                    <button
                        onClick={onMapVisualize}
                        className="w-full flex items-center justify-center gap-2 py-3 px-2 rounded-lg text-sm font-semibold shadow-lg bg-indigo-600 hover:bg-indigo-500 text-white transition-all border border-indigo-500"
                    >
                        <Eye size={18} className="text-white"/> Visualize Algorithm
                    </button>
                 </div>
                 
                 <div className="flex gap-2">
                    <button onClick={onMapClear} className="flex-1 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold"><Eraser size={14} /> Clear Path</button>
                    <button onClick={handleInternalReset} className="flex-1 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold"><RotateCcw size={14} /> Reset Map</button>
                 </div>

                 <p className="text-[10px] text-rose-500 text-center">"Visualize" works best on small areas (distance &lt; 15km)</p>

                 {/* Map Stats */}
                 {mapStats && (
                    <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700 space-y-3 animate-fade-in">
                      <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                         <span className="text-slate-400 text-xs uppercase">Distance</span>
                         <span className="text-xl font-mono text-emerald-400">{mapStats.distance}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-slate-700 pb-2">
                         <span className="text-slate-400 text-xs uppercase">Est. Time</span>
                         <span className="text-xl font-mono text-amber-400">{mapStats.duration}</span>
                      </div>
                      <div className="space-y-1 pt-1">
                         <div className="text-[10px] text-slate-500">FROM</div>
                         <div className="text-xs text-slate-300 truncate">{mapStats.start}</div>
                         <div className="text-[10px] text-slate-500 mt-1">TO</div>
                         <div className="text-xs text-slate-300 truncate">{mapStats.end}</div>
                      </div>
                    </div>
                 )}
              </div>
            </>
          )}

        </div>
        
        {/* Footer */}
        <div className="p-4 border-t border-slate-800 text-center hidden md:block">
          <p className="text-xs font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">Bhuvan Sai ©</p>
        </div>
      </div>

      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 max-w-lg w-full relative">
             <button onClick={() => setShowHelp(false)} className="absolute top-4 right-4 text-slate-400 hover:text-white"><X size={24} /></button>
             
             {helpMode === 'MENU' && (
                 <div className="space-y-4 text-center">
                     <h2 className="text-2xl font-bold text-white mb-2">Welcome to Path Visualizer</h2>
                     <p className="text-slate-400 text-sm mb-6">Choose a mode to learn how to use the visualizer.</p>
                     
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <button onClick={() => setHelpMode('GRID')} className="bg-slate-800 hover:bg-indigo-900/50 border border-slate-700 hover:border-indigo-500 p-6 rounded-xl flex flex-col items-center gap-3 transition-all group">
                             <Grid3X3 size={32} className="text-indigo-400 group-hover:scale-110 transition-transform"/>
                             <h3 className="font-bold text-slate-200">Grid Mode Guide</h3>
                             <p className="text-xs text-slate-400">Learn about nodes, walls, and maze generation.</p>
                         </button>
                         <button onClick={() => setHelpMode('MAP')} className="bg-slate-800 hover:bg-emerald-900/50 border border-slate-700 hover:border-emerald-500 p-6 rounded-xl flex flex-col items-center gap-3 transition-all group">
                             <MapIcon size={32} className="text-emerald-400 group-hover:scale-110 transition-transform"/>
                             <h3 className="font-bold text-slate-200">Real Map Guide</h3>
                             <p className="text-xs text-slate-400">Learn about searching and interactive pathfinding.</p>
                         </button>
                     </div>
                 </div>
             )}

             {helpMode === 'GRID' && (
                 <div>
                    <button onClick={() => setHelpMode('MENU')} className="flex items-center gap-1 text-slate-400 hover:text-white mb-4 text-xs"><ArrowRight className="rotate-180" size={14}/> Back to Menu</button>
                    <h2 className="text-xl font-bold mb-4 text-white flex items-center gap-2"><Grid3X3 className="text-indigo-500"/> Grid Mode Guide</h2>
                    <div className="space-y-4 text-sm text-slate-300">
                        <div className="flex gap-3">
                            <div className="w-8 h-8 bg-emerald-500 rounded shrink-0 flex items-center justify-center"><ChevronDown size={16} className="text-white"/></div>
                            <div>
                                <p className="font-bold text-white">Start & End Nodes</p>
                                <p className="text-xs text-slate-400">Drag and drop the Green (Start) and Red (End) icons to any position on the grid.</p>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <div className="w-8 h-8 bg-slate-800 border border-slate-600 rounded shrink-0"></div>
                            <div>
                                <p className="font-bold text-white">Walls</p>
                                <p className="text-xs text-slate-400">Click and drag on empty cells to create walls. Algorithms cannot pass through walls.</p>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <div className="w-8 h-8 bg-indigo-600 rounded shrink-0 flex items-center justify-center"><Play size={16} className="text-white"/></div>
                            <div>
                                <p className="font-bold text-white">Visualizing</p>
                                <p className="text-xs text-slate-400">Select an algorithm (like A* or DFS) and click "Find Path". Watch how it explores!</p>
                            </div>
                        </div>
                    </div>
                 </div>
             )}

             {helpMode === 'MAP' && (
                 <div>
                    <button onClick={() => setHelpMode('MENU')} className="flex items-center gap-1 text-slate-400 hover:text-white mb-4 text-xs"><ArrowRight className="rotate-180" size={14}/> Back to Menu</button>
                    <h2 className="text-xl font-bold mb-4 text-white flex items-center gap-2"><MapIcon className="text-emerald-500"/> Real Map Guide</h2>
                    <div className="space-y-4 text-sm text-slate-300">
                        <div className="flex gap-3">
                            <div className="w-8 h-8 bg-slate-800 border border-slate-700 rounded shrink-0 flex items-center justify-center"><Search size={16} className="text-slate-300"/></div>
                            <div>
                                <p className="font-bold text-white">Searching</p>
                                <p className="text-xs text-slate-400">Use the search bars with autocomplete to find path on a Real Map.</p>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <div className="w-8 h-8 bg-slate-800 border border-slate-700 rounded shrink-0 flex items-center justify-center"><Eye size={16} className="text-slate-300"/></div>
                            <div>
                                <p className="font-bold text-white">Visualize Algo</p>
                                <p className="text-xs text-slate-400">Fetches the actual road network graph and runs the algorithm step-by-step. <span className="text-rose-400">Limit: 15km range.</span></p>
                            </div>
                        </div>
                    </div>
                 </div>
             )}
          </div>
        </div>
      )}
    </>
  );
};

export default Sidebar;