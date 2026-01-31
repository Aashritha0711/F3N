import { GoogleGenAI, Type } from '@google/genai';



const ai = new GoogleGenAI({
  apiKey: process.env.API_KEY!,
});

/**
 * Converts a Blob to Base64 string.
 */
export const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64String = result.split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

/**
 * Helper function: Try multiple models in order for generation
 */
async function tryModels(
  modelList: string[],
  contents: any[],
  config?: any
) {
  for (const model of modelList) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents,
        ...(config || {}),
      });

      const text =
        response.text ??
        response.candidates?.[0]?.content?.parts?.[0]?.text;

      if (text) return { text, usedModel: model };
    } catch (e) {
      console.warn(`Model ${model} failed, trying next. Error:`, e);
      continue;
    }
  }
  throw new Error('All fallback models failed.');
}

/**
 * Run transcription and SOAP note generation (text-only)
 */
export async function runGemini(
  audioBase64: string,
  attachments: { mimeType: string; data: string }[]
) {
const transcriptionModels = [
  'models/gemini-2.5-flash-lite',
  'models/gemini-flash-latest',
  'models/gemini-2.5-flash'
];

const soapModels = [
  'models/gemini-2.5-flash-lite',
  'models/gemini-flash-latest',
  'models/gemini-2.5-flash'
];


  /* ---------------- TRANSCRIPTION ---------------- */
  const transcriptionContents = [
    {
      role: 'user',
      parts: [
        { inlineData: { mimeType: 'audio/wav', data: audioBase64 } },
        { text: 'Generate a high-fidelity medical transcript (text only).' },
      ],
    },
  ];

  const { text: transcript, usedModel: transcriptModel } = await tryModels(
    transcriptionModels,
    transcriptionContents
  );

  if (!transcript) throw new Error('Empty transcript from all models.');

  /* ---------------- SOAP GENERATION ---------------- */
  const prompt = `
ROLE: You are a Board-Certified Clinical Informatics Specialist and Medical Scribe.

INPUT MODALITIES:
1. AUDIO DICTATION/CONVERSATION: Contains the patient's spoken narrative, clinical observations, and doctor's verbal reasoning.
2. MULTIMODAL LAB DATA (PDFs/Images): Raw numerical values, reference ranges, and diagnostic markers.

TASK: Generate a high-fidelity SOAP note by reconciling the audio with lab reports.

SOAP SECTIONS:
- SUBJECTIVE: Extract symptoms, concerns, and history from audio.
- OBJECTIVE: Extract vitals, lab results, physical exam findings.
- ASSESSMENT: Combine subjective and objective into clinical impression.
- PLAN: Treatments, referrals, follow-ups.

TRANSCRIPT: Provide a clean, verbatim transcript of the audio.

OUTPUT: Return a JSON object with:
{
  title: string,
  soap: {
    subjective: string,
    objective: string,
    assessment: string,
    plan: string[]
  },
  transcript: string,
  tags: string[]
}
`;

  const soapContents = [
    {
      role: 'user',
      parts: [
        ...attachments.map(a => ({ inlineData: a })),
        { text: `${prompt}\n\nTRANSCRIPT:\n${transcript}` },
      ],
    },
  ];

  const { text: rawSoapText, usedModel: soapModel } = await tryModels(
    soapModels,
    soapContents,
    {
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          required: ['title', 'soap', 'transcript', 'tags'],
          properties: {
            title: { type: Type.STRING },
            soap: {
              type: Type.OBJECT,
              required: ['subjective', 'objective', 'assessment', 'plan'],
              properties: {
                subjective: { type: Type.STRING },
                objective: { type: Type.STRING },
                assessment: { type: Type.STRING },
                plan: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
            },
            transcript: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    }
  );

  if (!rawSoapText) throw new Error('Empty SOAP response from all models.');

  try {
    const parsed = JSON.parse(rawSoapText);
    return {
      transcript,
      ...parsed,
      usedTranscriptionModel: transcriptModel,
      usedSoapModel: soapModel,
    };
  } catch (e) {
    console.error('Parse error:', rawSoapText);
    throw new Error('Failed to parse SOAP output from Gemini.');
  }
}


// import axios from "axios";
// import OpenAI from "openai";

// type VLLMResponse = {
//   choices: {
//     message: {
//       content: string;
//     };
//   }[];
// };


// /* ================= CONFIG ================= */

// // vLLM (local / private)
// const VLLM_URL = "http://localhost:8000/v1/chat/completions";
// const VLLM_MODEL = "meta-llama/Meta-Llama-3-8B-Instruct";

// // OpenAI Whisper (audio → text)
// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY!,
// });

// /* ================= TYPES ================= */

// type Attachment = {
//   mimeType: string;
//   data: string; // text extracted from PDFs/images
// };

// type SoapOutput = {
//   title: string;
//   soap: {
//     subjective: string;
//     objective: string;
//     assessment: string;
//     plan: string[];
//   };
//   transcript: string;
//   tags: string[];
//   usedTranscriptionModel: string;
//   usedSoapModel: string;
// };

// /* ================= HELPERS ================= */

// /**
//  * Converts a Blob to Base64 string (UNCHANGED)
//  */
// export const blobToBase64 = (blob: Blob): Promise<string> => {
//   return new Promise((resolve, reject) => {
//     const reader = new FileReader();
//     reader.onloadend = () => {
//       const result = reader.result as string;
//       const base64String = result.split(",")[1];
//       resolve(base64String);
//     };
//     reader.onerror = reject;
//     reader.readAsDataURL(blob);
//   });
// };

// /**
//  * Convert Base64 audio → File for Whisper
//  */
// function base64ToFile(base64: string, filename = "audio.wav") {
//   const buffer = Buffer.from(base64, "base64");
//   return new File([buffer], filename, { type: "audio/wav" });
// }

// /**
//  * Audio → Text using OpenAI Whisper
//  */
// async function transcribeAudio(audioBase64: string): Promise<string> {
//   const audioFile = base64ToFile(audioBase64);

//   const transcription = await openai.audio.transcriptions.create({
//     file: audioFile,
//     model: "whisper-1",
//     response_format: "text",
//   });

//   if (!transcription || transcription.trim().length === 0) {
//     throw new Error("Whisper returned empty transcription.");
//   }

//   return transcription;
// }

// /**
//  * Call vLLM (OpenAI-compatible)
//  */
// async function callVLLM(messages: any[]): Promise<string> {
//   const response = await axios.post<VLLMResponse>(VLLM_URL, {
//     model: VLLM_MODEL,
//     messages,
//     temperature: 0.2,
//   });

//   return response.data.choices[0].message.content;
// }


// /**
//  * Attachments → readable text
//  */
// function attachmentsToText(attachments: Attachment[]): string {
//   if (!attachments || attachments.length === 0) return "None";

//   return attachments
//     .map(
//       (a, i) =>
//         `Attachment ${i + 1} (${a.mimeType}):\n${a.data}`
//     )
//     .join("\n\n");
// }

// /* ================= MAIN FUNCTION ================= */

// /**
//  * DROP-IN REPLACEMENT for runGemini()
//  */
// export async function runGemini(
//   audioBase64: string,
//   attachments: Attachment[]
// ): Promise<SoapOutput> {

//   /* ---------- TRANSCRIPTION ---------- */
//   const transcript = await transcribeAudio(audioBase64);

//   /* ---------- SOAP GENERATION ---------- */
//   const attachmentsText = attachmentsToText(attachments);

//   const prompt = `
// ROLE:
// You are a Board-Certified Clinical Informatics Specialist and Medical Scribe.

// TASK:
// Generate a high-fidelity SOAP note by reconciling the transcript with lab data.

// STRICT OUTPUT RULES:
// - Output ONLY valid JSON
// - No markdown
// - No explanations
// - No extra text

// JSON FORMAT:
// {
//   "title": string,
//   "soap": {
//     "subjective": string,
//     "objective": string,
//     "assessment": string,
//     "plan": string[]
//   },
//   "transcript": string,
//   "tags": string[]
// }

// If the output is not valid JSON, FIX IT and output again.
// `;

//   const messages = [
//     {
//       role: "system",
//       content:
//         "You are a precise, safety-focused medical documentation assistant.",
//     },
//     {
//       role: "user",
//       content: `
// ${prompt}

// LAB DATA:
// ${attachmentsText}

// TRANSCRIPT:
// ${transcript}
// `,
//     },
//   ];

//   const rawSoap = await callVLLM(messages);

//   try {
//     const parsed = JSON.parse(rawSoap);

//     return {
//       ...parsed,
//       transcript,
//       usedTranscriptionModel: "openai-whisper-1",
//       usedSoapModel: VLLM_MODEL,
//     };
//   } catch (err) {
//     console.error("Invalid JSON from vLLM:", rawSoap);
//     throw new Error("Failed to parse SOAP JSON from vLLM.");
//   }
// }
