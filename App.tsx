import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import AudioRecorder from './components/AudioRecorder';
import NoteDetails from './components/NoteDetails';
import { AppView, Note, ProcessingState } from './types';
import { processAudioScribe } from './services/geminiService';
import { SparklesIcon } from './components/Icons';

const LOCAL_STORAGE_KEY = 'F3N_notes';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.NEW_SCRIBE);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [processingState, setProcessingState] = useState<ProcessingState>({
    isProcessing: false,
    statusMessage: '',
  });

  useEffect(() => {
    const savedNotes = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (savedNotes) {
      try {
        setNotes(JSON.parse(savedNotes));
      } catch (e) {
        console.error("Failed to parse notes", e);
      }
    }
  }, []);

  useEffect(() => {
    const notesToSave = notes.map(({ audioUrl, ...rest }) => rest);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notesToSave));
  }, [notes]);

  const handleRecordingComplete = async (audioBlob: Blob, attachments: File[]) => {
    setProcessingState({
      isProcessing: true,
      statusMessage: 'Fusing audio and lab reports...',
      errorMessage: undefined,
    });

    try {
      const result = await processAudioScribe(audioBlob, attachments);
      const audioUrl = URL.createObjectURL(audioBlob);

      const newNote: Note = {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        audioUrl,
        ...result,
      };

      setNotes(prev => [newNote, ...prev]);
      setActiveNoteId(newNote.id);
      setView(AppView.NOTE_DETAILS);
      setProcessingState({ isProcessing: false, statusMessage: '' });
    } catch (error: any) {
      console.error("Processing failed", error);
      setProcessingState({
        isProcessing: false,
        statusMessage: '',
        errorMessage: error?.message || 'Failed to process inputs. Please try again.',
      });
    }
  };

  const handleNoteSelect = (noteId: string) => {
    setActiveNoteId(noteId);
    setView(AppView.NOTE_DETAILS);
  };

  const handleDeleteNote = (noteId: string) => {
    if (confirm("Are you sure you want to delete this note?")) {
      setNotes(prev => prev.filter(n => n.id !== noteId));
      if (activeNoteId === noteId) {
        setActiveNoteId(null);
        setView(AppView.NEW_SCRIBE);
      }
    }
  };

  const activeNote = notes.find(n => n.id === activeNoteId);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 font-sans overflow-hidden">
      <Sidebar
        currentView={view}
        notes={notes}
        onChangeView={(v) => {
          setView(v);
          if (v === AppView.NEW_SCRIBE) setActiveNoteId(null);
          setProcessingState(prev => ({ ...prev, errorMessage: undefined }));
        }}
        onSelectNote={handleNoteSelect}
        activeNoteId={activeNoteId}
      />

      <main className="flex-1 flex flex-col relative min-h-0 min-w-0">
        {view === AppView.NEW_SCRIBE && (
          <div className="flex-1 overflow-y-auto overscroll-contain bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-50/50 via-slate-50 to-white">
            <div className="min-h-full flex flex-col items-center justify-center p-6 py-8 md:py-10 lg:py-12">
              <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-200/20 blur-3xl"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-cyan-200/20 blur-3xl"></div>
              </div>

              <div className="z-10 w-full flex flex-col items-center">
                <div className="mb-6 flex flex-col items-center">
                  <div className="p-4 bg-white rounded-3xl shadow-sm border border-slate-100 mb-4 transform hover:rotate-3 transition-transform">
                    <SparklesIcon className="w-10 h-10 text-indigo-500" />
                  </div>
                  <h1 className="text-4xl font-extrabold text-slate-800 tracking-tight text-center">
                    From Findings to Final Notes
                  </h1>
                  {/* <p className="text-slate-500 mt-2 font-medium">
                    From Findings to Final Notes
                  </p> */}
                </div>

                <AudioRecorder
                  onRecordingComplete={handleRecordingComplete}
                  isProcessing={processingState.isProcessing}
                />

                {processingState.isProcessing && (
                  <div className="mt-8 flex flex-col items-center animate-pulse">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <div className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <div className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-bounce" />
                    </div>
                    <div className="text-indigo-600 font-bold tracking-[0.15em] uppercase text-[10px]">
                      {processingState.statusMessage}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-2 font-semibold">
                      Gemini 3 Flash is analyzing your session
                    </div>
                  </div>
                )}

                {processingState.errorMessage && (
                  <div className="mt-8 p-5 bg-red-50 border border-red-200 rounded-2xl text-red-600 flex items-center gap-4 max-w-lg shadow-md">
                    <div className="text-sm font-semibold leading-relaxed">
                      {processingState.errorMessage}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {view === AppView.NOTE_DETAILS && activeNote && (
          <NoteDetails
            note={activeNote}
            onBack={() => {
              setView(AppView.DASHBOARD);
              setActiveNoteId(null);
            }}
            onDelete={handleDeleteNote}
          />
        )}

        {view === AppView.DASHBOARD && (
          <div className="flex-1 flex items-center justify-center text-slate-400 bg-slate-50">
            <div className="text-center bg-white p-12 rounded-3xl border border-slate-100 shadow-sm max-w-sm">
              <p className="text-slate-600 font-semibold mb-2">No Active Scribe</p>
              <button
                onClick={() => setView(AppView.NEW_SCRIBE)}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors"
              >
                Create New Scribe
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
