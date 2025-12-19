import { GoogleGenAI, Type } from "@google/genai";
import { Note } from "../types";

// Helper to convert Blob to Base64
const blobToBase64 = (blob: Blob): Promise<string> => {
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

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const processAudioScribe = async (audioBlob: Blob, attachments: File[] = []): Promise<Omit<Note, 'id' | 'createdAt' | 'audioUrl'>> => {
  // Always use a named parameter and obtain the API key exclusively from the environment variable
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  // Prepare Audio Part
  const base64Audio = await blobToBase64(audioBlob);
  const audioPart = {
    inlineData: {
      mimeType: audioBlob.type || 'audio/webm',
      data: base64Audio
    }
  };

  // Prepare Attachment Parts (PDFs/Images - specifically lab reports)
  const attachmentParts = await Promise.all(attachments.map(async (file) => {
    const base64Data = await blobToBase64(file);
    return {
      inlineData: {
        mimeType: file.type,
        data: base64Data
      }
    };
  }));

  const prompt = `
    ROLE: You are a Board-Certified Clinical Informatics Specialist and Medical Scribe.
    
    INPUT MODALITIES:
    1. AUDIO DICTATION/CONVERSATION: This contains the patient's spoken narrative, clinical observations, and the doctor's verbal reasoning.
    2. MULTIMODAL LAB DATA (PDFs/Images): These contain raw numerical values, reference ranges, and diagnostic markers.

    STRICT FUSION TASK:
    Generate a high-fidelity SOAP note by contextually reconciling the audio with the lab reports. 

    FUSION LOGIC INSTRUCTIONS:
    - CROSS-REFERENCE: If the doctor says "Your glucose is a bit high," find the exact Glucose value in the Lab Reports.
    - RECONCILIATION: If there is a discrepancy between a spoken value and a printed lab value, list both but flag the lab report as the primary source of truth for numerical data.
    - CONTEXTUALIZATION: In the Assessment, explain how the patient's symptoms (from audio) correlate with the biochemical findings (from labs). For example, "Patient's fatigue (Subjective) correlates with the HbA1c of 8.2% noted in the 10/24 lab report (Objective)."

    SOAP SECTION GUIDELINES:
    - SUBJECTIVE: Focus on symptoms, patient concerns, and history extracted from the AUDIO.
    - OBJECTIVE: DO NOT generalise. Extract specific vitals, lab values, and test results from the LAB REPORTS. Use the AUDIO for physical exam findings mentioned by the doctor.
    - ASSESSMENT: Provide a synthesized clinical impression that joins the subjective symptoms with the objective lab data.
    - PLAN: Detail treatments, referrals, or follow-up tests mentioned in the AUDIO, ensuring they address the abnormalities found in the LABS.

    TRANSCRIPT: Provide a clean, verbatim-style transcript of the audio.
    
    OUTPUT: Return a JSON object following the specific schema.
  `;

  let response;
  const maxRetries = 3;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      response = await ai.models.generateContent({
        model: "gemini-3-flash-preview", 
        contents: {
          parts: [
            audioPart,
            ...attachmentParts,
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "A professional medical title for the note" },
              soap: {
                type: Type.OBJECT,
                properties: {
                  subjective: { type: Type.STRING },
                  objective: { type: Type.STRING },
                  assessment: { type: Type.STRING },
                  plan: { 
                    type: Type.ARRAY, 
                    items: { type: Type.STRING } 
                  }
                },
                required: ["subjective", "objective", "assessment", "plan"]
              },
              transcript: { type: Type.STRING },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["title", "soap", "transcript", "tags"]
          }
        }
      });
      break;
    } catch (error: any) {
      const errorStr = error.toString();
      const isRetryable = errorStr.includes("503") || errorStr.includes("429");
      if (isRetryable && attempt < maxRetries - 1) {
        await wait(2000 * Math.pow(2, attempt));
        continue;
      }
      throw error;
    }
  }

  if (!response || !response.text) {
    throw new Error("Empty response from AI service.");
  }

  try {
    const jsonStr = response.text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
    return JSON.parse(jsonStr);
  } catch (e) {
    console.error("Parse error:", response.text);
    throw new Error("Failed to parse fused clinical data. The AI output was not valid JSON.");
  }
};