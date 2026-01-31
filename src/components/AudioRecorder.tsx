import React, { useState, useRef, useCallback } from 'react';
import { 
  MicIcon, StopIcon, UploadIcon, DocumentTextIcon, PlusIcon, TrashIcon, 
  SparklesIcon, CheckIcon, AlertIcon, InfoIcon, UserIcon, CalendarIcon, MailIcon 
} from './Icons';
import { PatientData } from '../../types';

interface AudioRecorder {
  onComplete: (blob: Blob, attachments: File[], patient: PatientData) => void;
  isProcessing: boolean;
}

const AudioRecorder: React.FC<AudioRecorder> = ({ onComplete, isProcessing }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [pendingAudioBlob, setPendingAudioBlob] = useState<Blob | null>(null);
  const [patient, setPatient] = useState<PatientData>({
    id: '',
  name: '',
  dob: '',
  mobileOrEmail: '',
});

const [patientDOB, setPatientDOB] = useState('');


  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  // ------------------- Audio Recording -------------------
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setPendingAudioBlob(blob);
        stopVisualizer();
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setDuration(0);
      timerRef.current = window.setInterval(() => setDuration(prev => prev + 1), 1000);
      setupVisualizer(stream);
    } catch (err) {
      console.error("Microphone access error:", err);
      alert("Microphone access is required for clinical recording. Please enable permissions in your browser.");
    }
  };

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isRecording]);

  // ------------------- Audio Visualizer -------------------
  const setupVisualizer = (stream: MediaStream) => {
    if (!canvasRef.current) return;
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    analyserRef.current = audioContextRef.current.createAnalyser();
    sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
    sourceRef.current.connect(analyserRef.current);
    analyserRef.current.fftSize = 256;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      if (!analyserRef.current) return;
      animationFrameRef.current = requestAnimationFrame(draw);
      analyserRef.current.getByteFrequencyData(dataArray);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (dataArray[i] / 255) * canvas.height;
        ctx.fillStyle = `rgba(79, 70, 229, ${0.4 + (barHeight / canvas.height) * 0.6})`;

        const radius = 4;
        const barX = x;
        const barY = canvas.height - barHeight;

        ctx.beginPath();
        ctx.roundRect(barX, barY, barWidth, Math.max(barHeight, 4), [radius, radius, 0, 0]);
        ctx.fill();

        x += barWidth + 2;
      }
    };
    draw();
  };

  const stopVisualizer = () => {
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(console.error);
    }
  };

  // ------------------- File Handling -------------------
  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('audio/')) {
        alert("Please select a valid audio file.");
        return;
      }
      setPendingAudioBlob(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      setAttachments(prev => [...prev, ...Array.from(files)]);
    }
    if (attachmentInputRef.current) attachmentInputRef.current.value = '';
  };

  const removeAttachment = (idx: number) => setAttachments(prev => prev.filter((_, i) => i !== idx));
  const discardPendingAudio = () => { setPendingAudioBlob(null); setDuration(0); };

  // ------------------- Processing -------------------
const handleStartProcessing = () => {
  if (!patient.name || !patient.dob) {
    alert("Patient name and date of birth are required.");
    return;
  }

  if (!pendingAudioBlob) return;

  onComplete(pendingAudioBlob, attachments, patient);
};


  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // ------------------- Patient Form (Merged) -------------------
  const calculateAge = (dob: string) => {
    if (!dob) return undefined;
    const birthDate = new Date(dob);
    const diff = Date.now() - birthDate.getTime();
    const ageDt = new Date(diff);
    return Math.abs(ageDt.getUTCFullYear() - 1970);
  };

  const updatePatientField = (field: keyof PatientData, value: string) => {
    const newData = { ...patient, [field]: value };
    if (field === 'dob') newData.age = calculateAge(value);
    setPatient(newData);
  };

  // ------------------- Render -------------------
  return (
    <div className="w-full max-w-2xl mx-auto bg-white rounded-[2.5rem] shadow-2xl shadow-indigo-100/50 border border-slate-100 p-8 md:p-12 transition-all">
      
      {/* Header */}
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <SparklesIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight leading-none mb-1">MediScribe AI</h1>
            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Intelligent Clinical Assistant</p>
          </div>
        </div>
        <div className="hidden sm:flex flex-col items-end">
          <div className="bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-100">
            {/* <span className="text-indigo-600 text-[10px] font-black uppercase tracking-[0.15em]">Gemini 3 Pro Engine</span> */}
          </div>
          <p className="text-[9px] text-slate-300 font-bold mt-1 uppercase tracking-tighter italic">Clinical Accuracy Priority</p>
        </div>
      </div>

      {/* ------------------- Patient Form ------------------- */}
      <div className="w-full space-y-4 mb-8">
        <div className="flex items-center gap-2 mb-2">
            <div className="w-8 h-1 bg-indigo-500 rounded-full" />
            <h2 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em]">Patient Identification</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <UserIcon className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Full Name"
              disabled={isProcessing || isRecording}
              value={patient.name}
              onChange={e => updatePatientField('name', e.target.value)}
              className="block w-full pl-11 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-2xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all text-sm font-medium placeholder:text-slate-400"
            />
          </div>

          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <MailIcon className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Mobile or Email"
              disabled={isProcessing || isRecording}
              value={patient.mobileOrEmail}
              onChange={e => updatePatientField('mobileOrEmail', e.target.value)}
              className="block w-full pl-11 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-2xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all text-sm font-medium placeholder:text-slate-400"
            />
          </div>

          <div className="relative group md:col-span-2 flex gap-3">
            <div className="relative flex-1 group">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <CalendarIcon className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
              </div>
              <input
                type="date"
                disabled={isProcessing || isRecording}
                value={patient.dob || ''}
                onChange={e => updatePatientField('dob', e.target.value)}
                className="block w-full pl-11 pr-4 py-3 bg-slate-50 border-2 border-transparent rounded-2xl focus:border-indigo-500 focus:bg-white focus:ring-0 transition-all text-sm font-medium text-slate-700"
              />
            </div>
            {patient.age !== undefined && (
              <div className="flex items-center justify-center px-6 bg-indigo-50 text-indigo-700 font-bold text-sm rounded-2xl border border-indigo-100">
                {patient.age} yrs
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recording Visualizer Container */}
      <div className="relative w-full h-36 bg-slate-50 rounded-[2.5rem] mb-10 overflow-hidden flex items-center justify-center border-2 border-slate-100 shadow-inner group">
        <canvas ref={canvasRef} width={1000} height={144} className="w-full h-full opacity-40 transition-opacity group-hover:opacity-60" />
        
        {isRecording && (
          <div className="absolute top-5 left-5 flex items-center gap-3 bg-white/95 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-red-100 shadow-xl">
            <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
            <span className="text-xs font-black text-red-600 uppercase tracking-widest tabular-nums">{formatTime(duration)}</span>
          </div>
        )}

        {!isRecording && !pendingAudioBlob && (
          <div className="text-center text-slate-300 pointer-events-none transition-all duration-500">
             <MicIcon className="w-14 h-14 mx-auto mb-3 opacity-10 scale-110" />
             <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">System Ready for Stream</p>
          </div>
        )}

        {pendingAudioBlob && !isRecording && (
          <div className="absolute inset-0 bg-indigo-600/5 flex flex-col items-center justify-center backdrop-blur-sm animate-in fade-in duration-500">
             <div className="bg-white/90 px-6 py-3 rounded-[1.5rem] border border-indigo-100 shadow-xl flex items-center gap-3">
                <div className="p-2 bg-green-50 text-green-500 rounded-full">
                  <CheckIcon className="w-4 h-4" />
                </div>
                <span className="text-xs font-black text-slate-800 uppercase tracking-widest">Encounter Staged</span>
             </div>
             <button onClick={discardPendingAudio} className="mt-4 text-[9px] font-black text-slate-400 hover:text-red-500 uppercase tracking-widest transition-colors flex items-center gap-1.5">
                <TrashIcon className="w-3 h-3" /> Discard & Re-record
             </button>
          </div>
        )}
      </div>

      {/* Clinical Evidence Section */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-5 px-1">
          <div className="flex items-center gap-3">
             <div className="w-1.5 h-6 bg-indigo-600 rounded-full" />
             <h2 className="text-xs font-black text-slate-900 uppercase tracking-wider">Clinical Evidence</h2>
             <div className="group relative">
                <InfoIcon className="w-4 h-4 text-slate-300 cursor-help" />
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2.5 bg-slate-900 text-[10px] text-white rounded-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all shadow-xl z-10 font-medium">
                  Add lab reports, imaging, or previous notes to improve AI assessment accuracy.
                </div>
             </div>
          </div>
          <button 
            onClick={() => attachmentInputRef.current?.click()} 
            disabled={isProcessing || isRecording}
            className="text-[10px] bg-slate-50 text-indigo-600 font-black uppercase tracking-widest flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-indigo-50 border border-slate-200 transition-all active:scale-95"
          >
            <PlusIcon className="w-3 h-3" /> Add Documents
          </button>
        </div>

        <div className={`min-h-[140px] max-h-72 overflow-y-auto overscroll-contain border-2 border-dashed rounded-[2.5rem] p-5 transition-all scroll-smooth ${attachments.length > 0 ? 'border-indigo-200 bg-indigo-50/20 shadow-inner' : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'}`}>
          {attachments.length === 0 ? (
            <div 
              onClick={() => !isRecording && !isProcessing && attachmentInputRef.current?.click()} 
              className="h-full min-h-[100px] flex flex-col items-center justify-center text-slate-300 cursor-pointer py-6 group"
            >
              <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-100 mb-3 transition-transform group-hover:scale-110 group-hover:border-indigo-200">
                <DocumentTextIcon className="w-8 h-8 opacity-20 group-hover:opacity-50 group-hover:text-indigo-500 transition-all" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-indigo-500 transition-colors">Lab Reports • Clinical Imaging • PDF</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {attachments.map((file, idx) => (
                <div key={idx} className="relative group bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-4 shadow-sm hover:border-indigo-300 hover:shadow-md transition-all animate-in slide-in-from-bottom-2 duration-300">
                  <div className={`p-3 rounded-xl ${file.type.includes('pdf') ? 'bg-red-50 text-red-500' : 'bg-indigo-50 text-indigo-500'}`}>
                    <DocumentTextIcon className="w-5 h-5 flex-shrink-0" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-slate-800 truncate pr-6 leading-tight">{file.name}</p>
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1">{(file.size / 1024).toFixed(0)} KB • {file.type.split('/')[1].toUpperCase()}</p>
                  </div>
                  <button 
                    onClick={() => removeAttachment(idx)} 
                    className="absolute top-2 right-2 p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        <input type="file" ref={attachmentInputRef} onChange={handleAttachment} accept=".pdf,image/*" multiple className="hidden" />
      </div>

      {/* Main Actions */}
      <div className="flex flex-col items-center gap-8 pt-8 border-t border-slate-100">
        {isProcessing ? (
          <div className="flex flex-col items-center gap-6 py-6 w-full">
            <div className="relative w-20 h-20">
               <div className="absolute inset-0 border-4 border-indigo-100 rounded-full" />
               <div className="absolute inset-0 border-4 border-t-indigo-600 rounded-full animate-spin" />
               <SparklesIcon className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-indigo-600 animate-pulse" />
            </div>
            <div className="text-center">
              <p className="text-xs font-black text-indigo-600 uppercase tracking-[0.25em] animate-pulse">Orchestrating Analysis Pipeline</p>
              <p className="text-[10px] text-slate-400 font-bold mt-2">Encoding Audio & Extracting Clinical Entities...</p>
            </div>
          </div>
        ) : pendingAudioBlob ? (
          <div className="flex flex-col items-center gap-6 w-full">
            <button
              onClick={handleStartProcessing}
              className="group relative w-full py-6 bg-gradient-to-br from-indigo-600 via-indigo-700 to-indigo-800 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] shadow-2xl shadow-indigo-200/50 flex items-center justify-center gap-4 transition-all hover:scale-[1.02] active:scale-[0.98] overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <SparklesIcon className="w-5 h-5 animate-pulse" /> 
              Generate Clinical Note
              <CheckIcon className="w-5 h-5 opacity-40 group-hover:opacity-100 transition-opacity" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-6 w-full">
            <div className="relative flex items-center justify-center">
               {isRecording && (
                 <div className="absolute w-36 h-36 bg-red-100 rounded-full animate-ping opacity-20" />
               )}
               <button 
                 onClick={isRecording ? stopRecording : startRecording} 
                 className={`relative w-15 h-15 rounded-full flex items-center justify-center shadow-2xl transition-all duration-500 active:scale-90 ${isRecording ? 'bg-red-500 shadow-red-200 hover:bg-red-600' : 'bg-indigo-600 shadow-indigo-200 hover:bg-indigo-700'}`}
               >
                 {isRecording ? <StopIcon className="w-8 h-8 text-white" /> : <MicIcon className="w-12 h-12 text-white" />}
               </button>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] h-4">
              {isRecording ? "Listening to Patient Interaction..." : "Click to Start Clinical Dictation"}
            </p>
            
            {!isRecording && (
              <div className="w-full flex items-center gap-4 px-2 mt-4">
                <div className="flex-1 h-px bg-slate-100" />
                <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest whitespace-nowrap">Or Import Encounter</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>
            )}

            {!isRecording && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="group w-full py-4 rounded-2xl bg-slate-50 border border-slate-200 text-[10px] text-slate-500 hover:text-indigo-600 hover:border-indigo-300 hover:bg-white hover:shadow-lg font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all active:scale-[0.98]"
              >
                <UploadIcon className="w-4 h-4 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                Stage Existing Clinical Audio
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleAudioUpload}
                  accept="audio/*"
                  className="hidden"
                />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Safety & Compliance Footer */}
      <div className="mt-12 flex items-center justify-center gap-4 px-4 py-3 bg-slate-50/50 rounded-2xl border border-slate-100">
        <AlertIcon className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
        <p className="text-[9px] text-slate-400 font-bold leading-relaxed uppercase tracking-tight text-center">
          AI generated notes must be reviewed by a licensed clinician. Data is encrypted and HIPAA compliant during processing.
        </p>
      </div>
    </div>
  );
};

export default AudioRecorder;



