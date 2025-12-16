import React from 'react';
import { NodeType } from '../types';
import { ChevronRight, Target } from 'lucide-react';

interface NodeProps {
  row: number;
  col: number;
  type: NodeType;
  onMouseDown: (row: number, col: number) => void;
  onMouseEnter: (row: number, col: number) => void;
  onMouseUp: () => void;
  width: number;
  height: number;
}

const Node: React.FC<NodeProps> = ({
  row,
  col,
  type,
  onMouseDown,
  onMouseEnter,
  onMouseUp,
  width,
  height,
}) => {
  
  // Dynamic class assignment based on state
  let extraClassName = '';
  let Icon = null;

  switch (type) {
    case NodeType.WALL:
      extraClassName = 'node-wall bg-slate-800 border-slate-900';
      break;
    case NodeType.START:
      extraClassName = 'bg-emerald-500 shadow-lg shadow-emerald-500/50 scale-110 z-10';
      Icon = <ChevronRight size={16} className="text-white" strokeWidth={3} />;
      break;
    case NodeType.END:
      extraClassName = 'bg-rose-500 shadow-lg shadow-rose-500/50 scale-110 z-10';
      Icon = <Target size={16} className="text-white" strokeWidth={2.5} />;
      break;
    case NodeType.VISITED:
      extraClassName = 'node-visited bg-blue-500 border-blue-200';
      break;
    case NodeType.PATH:
      extraClassName = 'node-path bg-amber-400 border-amber-200 shadow-md';
      break;
    default:
      extraClassName = 'bg-slate-50 hover:bg-slate-200 border-slate-200';
  }

  return (
    <div
      id={`node-${row}-${col}`}
      className={`border border-opacity-50 transition-colors duration-0 flex items-center justify-center ${extraClassName}`}
      onMouseDown={() => onMouseDown(row, col)}
      onMouseEnter={() => onMouseEnter(row, col)}
      onMouseUp={onMouseUp}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      {Icon}
    </div>
  );
};

export default React.memo(Node);