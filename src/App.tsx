import React, { useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar';
import AudioRecorder from './components/AudioRecorder';
import NoteDetails from './components/NoteDetails';
import Auth from './components/Auth';
import { PatientData } from '../types';


import { AppView, Note, ProcessingState, AuthenticatedUser } from '../types';
import { processAudioScribe } from './services/geminiService';
import axios from 'axios';

const LOCAL_STORAGE_KEY = 'F3N_notes';

const App: React.FC = () => {
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [isInitializing, setIsInitializing] = useState(true);

  const [processingState, setProcessingState] = useState<ProcessingState>({
    isProcessing: false,
    statusMessage: '',
  });

  /* ---------------- INIT ---------------- */
  useEffect(() => {
    const init = () => {
      const savedUser = localStorage.getItem('scriberyte_session');
      if (savedUser) {
        const user: AuthenticatedUser = JSON.parse(savedUser);
        setCurrentUser(user);
        axios.defaults.headers.common['Authorization'] = `Bearer ${user.token}`;
      }

      const storedNotes = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedNotes) {
        setNotes(JSON.parse(storedNotes));
      }

      setIsInitializing(false);
    };

    init();
  }, []);

  /* -------- Persist notes -------- */
  useEffect(() => {
    const notesToSave = notes.map(({ audioUrl, ...rest }) => rest);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notesToSave));
  }, [notes]);

  /* ---------------- AUTH ---------------- */
  const handleAuthSuccess = (user: AuthenticatedUser) => {
    setCurrentUser(user);
    localStorage.setItem('scriberyte_session', JSON.stringify(user));
    axios.defaults.headers.common['Authorization'] = `Bearer ${user.token}`;
    setView(AppView.DASHBOARD);
  };

  const handleLogout = () => {
    localStorage.removeItem('scriberyte_session');
    setCurrentUser(null);
    setNotes([]);
    setActiveNoteId(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  /* ---------------- AUDIO → NOTE ---------------- */
  const handleRecordingComplete = async (
  audioBlob: Blob,
  attachments: File[],
  patient: PatientData
) => {
  if (!currentUser) return;

  setProcessingState({ isProcessing: true, statusMessage: 'Analyzing clinical audio...', errorMessage: '' });

  try {
    const result = await processAudioScribe(audioBlob, attachments, patient, currentUser.id);
    console.log("🔹 [FRONTEND] processAudioScribe result:", result);

    const audioUrl = URL.createObjectURL(audioBlob);

    const newNote: Note = {
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      doctorId: currentUser.id,
      patientId: patient.id,
      audioUrl,
      title: result.title ?? '',
      transcript: result.transcript ?? '',
      tags: result.tags ?? [],
      soap: {
        subjective: result.soap?.subjective ?? '',
        objective: result.soap?.objective ?? '',
        assessment: result.soap?.assessment ?? '',
        plan: result.soap?.plan ?? '',
      },
    };

    setNotes(prev => [newNote, ...prev]);
    setActiveNoteId(newNote.id);
    setView(AppView.NOTE_DETAILS);

  } catch (err: any) {
    console.error('[FRONTEND] handleRecordingComplete error:', err);
    setProcessingState({ isProcessing: false, statusMessage: '', errorMessage: err.message || 'Processing failed' });
    return;
  }

  setProcessingState({ isProcessing: false, statusMessage: '', errorMessage: '' });
};




  /* ---------------- DELETE NOTE ---------------- */
  const handleDeleteNote = async (noteId: string) => {
    try {
      setNotes(prev => prev.filter(n => n.id !== noteId));
      setActiveNoteId(null);
      setView(AppView.DASHBOARD);
    } catch (err) {
      console.error('Delete failed', err);
    }
  };

  /* ---------------- HELPERS ---------------- */
  const activeNote = useMemo(
    () => notes.find(n => n.id === activeNoteId),
    [notes, activeNoteId]
  );
  

console.log("🔹 [FRONTEND] activeNote:", activeNote);


  /* ---------------- UI STATES ---------------- */
  if (isInitializing) {
    return (
      <div className="h-screen flex items-center justify-center">
        Initializing…
      </div>
    );
  }

  if (!currentUser) {
    return <Auth onAuthSuccess={handleAuthSuccess} />;
  }

  /* ---------------- RENDER ---------------- */
  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar
        currentView={view}
        notes={notes}
        
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onChangeView={(v) => {
          setView(v);
          if (v === AppView.NEW_SCRIBE) setActiveNoteId(null);
        }}
        onSelectNote={(id) => {
          setActiveNoteId(id);
          setView(AppView.NOTE_DETAILS);
        }}
        activeNoteId={activeNoteId}
      />

      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 bg-white border-b flex items-center justify-between px-6">
          <span className="text-xs font-bold uppercase">
            {currentUser.role}
          </span>
          <button
            onClick={handleLogout}
            className="text-xs text-red-500 font-bold"
          >
            Logout
          </button>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {view === AppView.NEW_SCRIBE && currentUser.role === 'DOCTOR' && (
            <AudioRecorder
              onComplete={handleRecordingComplete}
              isProcessing={processingState.isProcessing}
            />
          )}

          {processingState.isProcessing && (
            <p className="mt-4 text-indigo-600 font-semibold">
              {processingState.statusMessage}
            </p>
          )}

          {processingState.errorMessage && (
            <p className="mt-4 text-red-600">
              {processingState.errorMessage}
            </p>
          )}

          {view === AppView.NOTE_DETAILS && activeNote && (
            <NoteDetails
              note={activeNote}
              onBack={() => {
                setView(AppView.DASHBOARD);
                setActiveNoteId(null);
              }}
              onDelete={() => handleDeleteNote(activeNote.id)}
            />
          )}

          {view === AppView.DASHBOARD && (
            <div className="text-center text-slate-500">
              Select or create a note
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
