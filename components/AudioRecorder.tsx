import React, { useState, useRef, useCallback } from 'react';
import {
  MicIcon,
  StopIcon,
  UploadIcon,
  DocumentTextIcon,
  PlusIcon,
  TrashIcon
} from './Icons';

interface AudioRecorderProps {
  onRecordingComplete: (blob: Blob, attachments: File[]) => void;
  isProcessing: boolean;
}

const AudioRecorder: React.FC<AudioRecorderProps> = ({
  onRecordingComplete,
  isProcessing
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<File[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const intervalRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  /* ------------------ Recording Logic ------------------ */

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermissionError(null);

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm'
      });

      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        onRecordingComplete(blob, attachments);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setDuration(0);

      intervalRef.current = window.setInterval(() => {
        setDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error(err);
      setPermissionError(
        'Microphone access is required for live clinical dictation.'
      );
    }
  };

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
  }, [isRecording]);

  /* ------------------ Upload Handlers ------------------ */

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('audio/')) {
      onRecordingComplete(file, attachments);
    }
  };

  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newFiles = Array.from(files as FileList).filter(
      (f) => f.type === 'application/pdf' || f.type.startsWith('image/')
    );

    setAttachments((prev) => [...prev, ...newFiles]);
    if (attachmentInputRef.current) attachmentInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  /* ------------------ UI ------------------ */

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto p-10 bg-white rounded-[2.5rem] shadow-2xl border border-slate-100">

      {/* Header */}
      <div className="mb-8 text-center">
        {/* <h2 className="text-3xl font-bold text-slate-800 mb-2">
          From Findings to Final Notes
        </h2> */}
        <p className="text-slate-500 text-sm font-medium">
          Dictate clinical notes or upload recordings with lab data.
        </p>
      </div>

      {permissionError && (
        <div className="mb-6 p-4 bg-red-50 text-red-600 rounded-2xl text-xs font-bold border border-red-100 w-full text-center">
          {permissionError}
        </div>
      )}

      {/* Attachments */}
      <div className="w-full mb-10">
        <div className="flex justify-between items-center mb-3 px-1">
          <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">
            Clinical Evidence
          </span>
          <button
            onClick={() => attachmentInputRef.current?.click()}
            disabled={isRecording || isProcessing}
            className="text-xs font-bold text-indigo-600 flex items-center gap-1 disabled:opacity-30"
          >
            <PlusIcon className="w-4 h-4" />
            ADD LAB DATA
          </button>
        </div>

        <div className="border-2 border-dashed rounded-2xl p-4 bg-slate-50">
          {attachments.length === 0 ? (
            <div
              onClick={() => attachmentInputRef.current?.click()}
              className="py-10 text-center text-slate-400 cursor-pointer"
            >
              Attach PDFs or images for AI fusion
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {attachments.map((file, idx) => (
                <div
                  key={idx}
                  className="relative flex items-center gap-3 bg-white p-3 rounded-xl border"
                >
                  <DocumentTextIcon className="w-6 h-6 text-indigo-500" />
                  <span className="text-xs font-semibold truncate flex-1">
                    {file.name}
                  </span>
                  <button
                    onClick={() => removeAttachment(idx)}
                    className="text-red-400 hover:text-red-600"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <input
          ref={attachmentInputRef}
          type="file"
          multiple
          accept=".pdf,image/*"
          onChange={handleAttachmentUpload}
          className="hidden"
        />
      </div>

      {/* Timer */}
      {isRecording && (
        <div className="mb-4 text-4xl font-mono font-black">
          {formatTime(duration)}
        </div>
      )}

      {/* Record Button */}
      <button
        onClick={isRecording ? stopRecording : startRecording}
        disabled={isProcessing}
        className={`w-24 h-24 rounded-full flex items-center justify-center transition-all
          ${isRecording ? 'bg-red-500' : 'bg-indigo-600'}
          ${isProcessing && 'opacity-40 cursor-not-allowed'}
        `}
      >
        {isRecording ? (
          <StopIcon className="w-10 h-10 text-white" />
        ) : (
          <MicIcon className="w-10 h-10 text-white" />
        )}
      </button>

      <p className="mt-4 text-xs font-bold tracking-widest text-slate-400 uppercase">
        {isRecording
          ? 'Recording in progress'
          : isProcessing
          ? 'Analyzing data'
          : 'Start Clinical Session'}
      </p>

      {/* Upload Audio */}
      {!isRecording && !isProcessing && (
        <button
          onClick={() => fileInputRef.current?.click()}
          className="mt-8 flex items-center gap-3 text-xs font-bold text-slate-500 border rounded-xl px-6 py-3 hover:border-indigo-400 hover:text-indigo-600"
        >
          <UploadIcon className="w-5 h-5" />
          Upload Existing Audio
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            onChange={handleAudioFileUpload}
            className="hidden"
          />
        </button>
      )}
    </div>
  );
};

export default AudioRecorder;
