
import React from 'react';
import { AppView, Note } from '../../types';
import { PlusIcon, DocumentTextIcon, SparklesIcon, XMarkIcon } from './Icons';

interface SidebarProps {
  currentView: AppView;
  notes: Note[];
  onChangeView: (view: AppView) => void;
  onSelectNote: (noteId: string) => void;
  activeNoteId: string | null;
  isOpen: boolean;
  onClose: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, notes, onChangeView, onSelectNote, activeNoteId, isOpen, onClose }) => {
  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <div className={`
        fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 text-white flex flex-col h-full border-r border-slate-800 transition-transform duration-300 ease-in-out
        lg:relative lg:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-6 border-b border-slate-800">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
                <SparklesIcon className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-300">
                F3N 
              </h1>
            </div>
            <button 
              onClick={onClose}
              className="lg:hidden p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>
          
          <button
            onClick={() => {
              onChangeView(AppView.NEW_SCRIBE);
              onClose(); // Close sidebar on mobile after selection
            }}
            className={`w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl transition-all duration-200 font-medium ${
              currentView === AppView.NEW_SCRIBE
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <PlusIcon className="w-5 h-5" />
            <span>New Scribe</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          <h3 className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Recent Notes</h3>
          {notes.length === 0 ? (
            <div className="px-3 text-sm text-slate-500 italic">No notes yet.</div>
          ) : (
            notes.map((note) => (
              <button
                key={note.id}
                onClick={() => {
                  onSelectNote(note.id);
                  onClose(); // Close sidebar on mobile after selection
                }}
                className={`w-full text-left p-3 rounded-lg text-sm transition-colors duration-200 flex items-start space-x-3 group ${
                  activeNoteId === note.id
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <DocumentTextIcon className={`w-5 h-5 flex-shrink-0 mt-0.5 ${activeNoteId === note.id ? 'text-indigo-400' : 'text-slate-600 group-hover:text-slate-500'}`} />
                <div className="truncate">
                  <div className="font-medium truncate">{note.title || "Untitled Note"}</div>
                  <div className="text-xs text-slate-500 mt-1 truncate">{new Date(note.createdAt).toLocaleDateString()}</div>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-500 text-center">
          Powered by Gemini 3 Flash
        </div>
      </div>
    </>
  );
};

export default Sidebar;
