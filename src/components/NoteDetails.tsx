import React, { useState } from 'react';
import { Note } from '../../types.js';
import { ChevronLeftIcon, TrashIcon, DocumentTextIcon, SparklesIcon } from './Icons.js';

interface NoteDetailsProps {
  note: Note;
  onBack: () => void;
  onDelete: (id: string) => void;
}

const NoteDetails: React.FC<NoteDetailsProps> = ({ note, onBack, onDelete }) => {
  const [showTranscript, setShowTranscript] = useState(false);

  // Use audioUrl directly
  const audioUrl = note.audioUrl || null;

  // Provide default empty values to prevent crashes
  const soap = note.soap || { subjective: '', objective: '', assessment: '', plan: [] };
  const plan = Array.isArray(soap.plan) ? soap.plan : [];

  return (
    <div className="flex flex-col h-full bg-slate-50 overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between p-6 px-8 border-b border-slate-200 bg-white z-10 shadow-sm">
        <div className="flex items-center gap-6">
          <button onClick={onBack} className="p-3 hover:bg-slate-100 rounded-2xl text-slate-500 transition-all active:scale-95" aria-label="Go back">
            <ChevronLeftIcon className="w-6 h-6" />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none">{note.title}</h1>
              <div className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[9px] font-black uppercase tracking-widest">SOAP v1.0</div>
            </div>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">
              Generated: {new Date(note.createdAt).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => onDelete(note.id)} className="p-3 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-2xl transition-all" aria-label="Delete note">
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-8 lg:p-12 space-y-10 max-w-7xl mx-auto w-full">
        {/* Audio Player */}
        {audioUrl && (
          <div className="bg-white p-6 rounded-[2rem] shadow-xl shadow-indigo-100/20 border border-slate-100 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <SparklesIcon className="w-4 h-4 text-white" />
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Source Audio Recording</span>
            </div>
            <audio src={audioUrl} controls className="w-full h-12 custom-audio-player" />
          </div>
        )}

        {/* SOAP Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Subjective */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 border-l-4 border-l-indigo-500 hover:shadow-md transition-shadow">
            <h3 className="text-indigo-600 font-black text-[11px] uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
              Subjective Findings
            </h3>
            <div className="text-slate-700 text-sm leading-relaxed font-medium space-y-4">
              {(soap.subjective || '').split('\n').map((para, i) => <p key={i}>{para}</p>)}
            </div>
          </div>

          {/* Objective */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 border-l-4 border-l-cyan-500 hover:shadow-md transition-shadow">
            <h3 className="text-cyan-600 font-black text-[11px] uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-500"></span>
              Objective Data
            </h3>
            <div className="text-slate-700 text-sm leading-relaxed font-medium space-y-4">
              {(soap.objective || '').split('\n').map((para, i) => <p key={i}>{para}</p>)}
            </div>
          </div>

          {/* Assessment */}
          <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600 to-indigo-800 p-8 md:p-10 rounded-[3rem] shadow-2xl shadow-indigo-200 border border-indigo-500/20 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:rotate-12 transition-transform duration-700">
              <SparklesIcon className="w-32 h-32 text-white" />
            </div>
            <h3 className="text-indigo-100 font-black text-[11px] uppercase tracking-[0.2em] mb-6 flex items-center gap-2 relative z-10">
              <span className="w-1.5 h-1.5 rounded-full bg-white"></span>
              Clinical Assessment
            </h3>
            <p className="text-white font-extrabold text-xl md:text-2xl leading-tight tracking-tight relative z-10">
              {soap.assessment || 'No assessment available'}
            </p>
          </div>

          {/* Plan */}
          <div className="lg:col-span-2 bg-white p-8 md:p-10 rounded-[3rem] shadow-sm border border-slate-100 border-l-4 border-l-purple-500">
            <h3 className="text-purple-600 font-black text-[11px] uppercase tracking-[0.2em] mb-8 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500"></span>
              Management Plan
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {plan.map((item, i) => (
                <div key={i} className="flex gap-4 group p-4 bg-slate-50/50 rounded-2xl hover:bg-slate-50 transition-colors">
                  <div className="flex-shrink-0 w-6 h-6 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center text-[10px] font-black">
                    {i + 1}
                  </div>
                  <p className="text-slate-700 text-sm font-semibold leading-relaxed">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Transcript */}
        {note.transcript && (
          <div className="pt-8 pb-12">
            <button onClick={() => setShowTranscript(!showTranscript)} className="w-full flex items-center justify-between p-6 bg-slate-100/50 hover:bg-slate-100 border border-slate-200 rounded-3xl transition-all">
              <div className="flex items-center gap-3">
                <DocumentTextIcon className="w-5 h-5 text-slate-400" />
                <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Verbatim Clinical Transcript</span>
              </div>
              <div className={`transition-transform duration-300 ${showTranscript ? 'rotate-180' : ''}`}>
                <ChevronLeftIcon className="w-5 h-5 -rotate-90 text-slate-400" />
              </div>
            </button>
            {showTranscript && (
              <div className="mt-4 p-8 bg-white border border-slate-200 rounded-[2rem] text-sm leading-relaxed text-slate-600 font-medium animate-in slide-in-from-top-4 duration-300 shadow-inner">
                <p className="whitespace-pre-wrap">{note.transcript}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteDetails;
