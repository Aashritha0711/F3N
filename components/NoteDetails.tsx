import React from 'react';
import { Note } from '../types';
import { ChevronLeftIcon, TrashIcon } from './Icons';

interface NoteDetailsProps {
  note: Note;
  onBack: () => void;
  onDelete: (id: string) => void;
}

const NoteDetails: React.FC<NoteDetailsProps> = ({ note, onBack, onDelete }) => {
  // Graceful fallback for legacy notes that might not have the SOAP structure
  const soap = note.soap || {
    subjective: "No data available.",
    objective: "No data available.",
    assessment: (note as any).summary || "No summary available.",
    plan: (note as any).actionItems || []
  };

  return (
    <div className="flex flex-col h-full bg-white overflow-hidden">
      {/* Header */}
      <div className="flex-shrink-0 flex items-center justify-between p-6 border-b border-slate-100 bg-white z-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors"
          >
            <ChevronLeftIcon className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 leading-tight">{note.title}</h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-sm text-slate-500">
                {new Date(note.createdAt).toLocaleString()}
              </p>
              {note.tags && note.tags.map(tag => (
                <span key={tag} className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs rounded-full font-medium">
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>
        <button
          onClick={() => onDelete(note.id)}
          className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          title="Delete Note"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-slate-50/50">
        <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
          
          {/* Audio Player Section */}
          {note.audioUrl && (
            <section className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-center">
               <audio controls src={note.audioUrl} className="w-full h-10" />
            </section>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Subjective */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col h-full">
               <div className="flex items-center gap-2 mb-4 border-b border-indigo-50 pb-3">
                 <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">S</div>
                 <h2 className="text-base font-bold text-slate-800">Subjective</h2>
               </div>
               <p className="text-slate-600 leading-relaxed whitespace-pre-line text-sm md:text-base">
                 {soap.subjective}
               </p>
            </div>

            {/* Objective */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col h-full">
               <div className="flex items-center gap-2 mb-4 border-b border-slate-50 pb-3">
                 <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center font-bold">O</div>
                 <h2 className="text-base font-bold text-slate-800">Objective</h2>
               </div>
               <p className="text-slate-600 leading-relaxed whitespace-pre-line text-sm md:text-base">
                 {soap.objective}
               </p>
            </div>

            {/* Assessment */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col h-full lg:col-span-2">
               <div className="flex items-center gap-2 mb-4 border-b border-purple-50 pb-3">
                 <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center font-bold">A</div>
                 <h2 className="text-base font-bold text-slate-800">Assessment</h2>
               </div>
               <p className="text-slate-700 leading-relaxed font-medium text-lg">
                 {soap.assessment}
               </p>
            </div>

            {/* Plan */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col h-full lg:col-span-2">
               <div className="flex items-center gap-2 mb-4 border-b border-emerald-50 pb-3">
                 <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold">P</div>
                 <h2 className="text-base font-bold text-slate-800">Plan</h2>
               </div>
               {soap.plan && soap.plan.length > 0 ? (
                 <ul className="space-y-3">
                   {soap.plan.map((item, idx) => (
                     <li key={idx} className="flex items-start gap-3 bg-slate-50 p-3 rounded-lg">
                       <div className="mt-1 w-5 h-5 rounded border-2 border-emerald-400 flex items-center justify-center flex-shrink-0 bg-white">
                         <div className="w-2.5 h-2.5 bg-emerald-400 rounded-sm" />
                       </div>
                       <span className="text-slate-700 font-medium">{item}</span>
                     </li>
                   ))}
                 </ul>
               ) : (
                 <p className="text-slate-400 italic">No specific plans or action items detected.</p>
               )}
            </div>

          </div>

          {/* Transcript Section */}
          <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 mt-8">
            <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wide mb-4">
              Full Transcript
            </h2>
            <div className="prose prose-slate max-w-none text-slate-600 text-sm">
              {note.transcript.split('\n').map((paragraph, i) => (
                <p key={i} className="mb-4 last:mb-0 leading-relaxed">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};

export default NoteDetails;