import { PatientData } from "../../types";

/* ---------- constants ---------- */
const FILLER_WORDS = ["um", "uh", "like", "you know", "ah", "erm"];
const TARGET_SAMPLE_RATE = 16000;

/* ---------- transcript cleanup ---------- */
function cleanTranscriptLocal(text: string): string {
  const regex = new RegExp(`\\b(${FILLER_WORDS.join('|')})\\b`, 'gi');
  return text.replace(regex, '').replace(/\s+/g, ' ').trim();
}

/* ---------- audio preprocessing ---------- */
async function preprocessAudioLocal(blob: Blob): Promise<Blob> {
  const arrayBuffer = await blob.arrayBuffer();
  const audioCtx = new AudioContext();
  const sourceBuffer = await audioCtx.decodeAudioData(arrayBuffer);
  const rawData = sourceBuffer.getChannelData(0);

  const threshold = 0.015;
  let start = 0;
  while (start < rawData.length && Math.abs(rawData[start]) < threshold) start++;

  let end = rawData.length - 1;
  while (end > start && Math.abs(rawData[end]) < threshold) end--;

  const trimmed = rawData.slice(start, end);
  const duration = trimmed.length / sourceBuffer.sampleRate;

  const offlineCtx = new OfflineAudioContext(
    1,
    Math.ceil(duration * TARGET_SAMPLE_RATE),
    TARGET_SAMPLE_RATE
  );

  const buffer = offlineCtx.createBuffer(1, trimmed.length, sourceBuffer.sampleRate);
  buffer.getChannelData(0).set(trimmed);

  const src = offlineCtx.createBufferSource();
  src.buffer = buffer;
  src.connect(offlineCtx.destination);
  src.start();

  const rendered = await offlineCtx.startRendering();
  return audioBufferToWavBlob(rendered);
}

/* ---------- wav conversion ---------- */
function audioBufferToWavBlob(buffer: AudioBuffer): Blob {
  const length = buffer.length * 2 + 44;
  const arr = new ArrayBuffer(length);
  const view = new DataView(arr);
  let pos = 0;

  const write32 = (v: number) => { view.setUint32(pos, v, true); pos += 4; };
  const write16 = (v: number) => { view.setUint16(pos, v, true); pos += 2; };

  write32(0x46464952);
  write32(length - 8);
  write32(0x45564157);
  write32(0x20746d66);
  write32(16);
  write16(1);
  write16(1);
  write32(TARGET_SAMPLE_RATE);
  write32(TARGET_SAMPLE_RATE * 2);
  write16(2);
  write16(16);
  write32(0x61746164);
  write32(length - pos - 4);

  buffer.getChannelData(0).forEach(sample => {
    view.setInt16(
      pos,
      Math.max(-1, Math.min(1, sample)) * 0x7fff,
      true
    );
    pos += 2;
  });

  return new Blob([arr], { type: 'audio/wav' });
}

/* ---------- main scribe function ---------- */
export async function processAudioScribe(
  audioBlob: Blob,
  attachments: File[],
  patient: PatientData,
  doctorId: string
): Promise<any> {
  try {
    console.log('[SCRIBE] Starting processAudioScribe');

    const processedAudio = await preprocessAudioLocal(audioBlob);

    const formData = new FormData();
    formData.append('audio', processedAudio);
    formData.append('patientName', patient.name);
    formData.append('patientDOB', patient.dob);
    formData.append('doctorId', doctorId);

    attachments.forEach(file =>
      formData.append('attachments', file)
    );

    const res = await fetch('http://localhost:3001/api/notes/scribe', {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error('Clinical reconciliation failed: ' + text);
    }

    const data = await res.json();
    data.transcript = cleanTranscriptLocal(data.transcript ?? '');

    return data;
  } catch (err) {
    console.error('[SCRIBE] Error:', err);
    throw err;
  }
}
