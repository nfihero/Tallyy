import { GoogleGenAI } from "@google/genai";
import {
  AgentActionSchema,
  ExtractedReceiptSchema,
  evaluateReceiptClarifications,
  type AgentAction,
  type ClarificationCardDraft,
  type EvidenceItem,
  type ExtractedReceipt,
  type JobConfig
} from "@tally/ledger";
import { z } from "zod";
import {
  RECEIPT_EXTRACTION_SYSTEM_PROMPT,
  VOICE_AND_TEXT_LOG_SYSTEM_PROMPT
} from "./prompts";

const AgentActionBatchSchema = z.object({
  actions: z.array(AgentActionSchema)
});

export interface AgentClientConfig {
  apiKey: string;
  modelId?: string;
}

export class TallySmallAgent {
  private readonly genai: GoogleGenAI;
  private readonly modelId: string;

  constructor(config: AgentClientConfig) {
    this.genai = new GoogleGenAI({ apiKey: config.apiKey });
    this.modelId = config.modelId ?? "gemini-2.5-flash";
  }

  /**
   * Parses a receipt image into validated JSON and runs the deterministic
   * clarification rules engine (sum check, duplicate check, double-tax guard, roll-up).
   */
  async processReceiptImage(params: {
    imageBase64: string;
    mimeType: "image/jpeg" | "image/png" | "image/webp";
    job: JobConfig;
    existingEvidence: EvidenceItem[];
  }): Promise<{
    receipt: ExtractedReceipt;
    clarifications: ClarificationCardDraft[];
  }> {
    const response = await this.genai.models.generateContent({
      model: this.modelId,
      config: {
        systemInstruction: RECEIPT_EXTRACTION_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.1
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.imageBase64
              }
            },
            {
              text: "Extract this store receipt into the required JSON structure."
            }
          ]
        }
      ]
    });

    const rawText = response.text ?? "{}";
    const parsedJson = JSON.parse(rawText);
    const receipt = ExtractedReceiptSchema.parse(parsedJson);

    const clarifications = evaluateReceiptClarifications({
      receipt,
      job: params.job,
      existingEvidence: params.existingEvidence
    });

    return { receipt, clarifications };
  }

  /**
   * Parses a short voice note (native multimodal audio) or quick text command
   * into deterministic, undoable ledger actions.
   */
  async parseVoiceOrText(params: {
    text?: string;
    audioBase64?: string;
    audioMimeType?: "audio/mp4" | "audio/m4a" | "audio/webm" | "audio/ogg";
    defaultHourlyCents: number;
    defaultMarkupPct: number;
    ratePresets: Array<{ label: string; unit: string; rateCents: number }>;
  }): Promise<AgentAction[]> {
    const parts: Array<Record<string, unknown>> = [];

    if (params.audioBase64 && params.audioMimeType) {
      parts.push({
        inlineData: {
          mimeType: params.audioMimeType,
          data: params.audioBase64
        }
      });
    }

    const contextSummary = JSON.stringify({
      defaultHourlyCents: params.defaultHourlyCents,
      defaultMarkupPct: params.defaultMarkupPct,
      ratePresets: params.ratePresets
    });

    parts.push({
      text: `Worker context: ${contextSummary}\nInstruction: ${params.text ?? "Transcribe the voice memo and emit structured billing actions."}`
    });

    const response = await this.genai.models.generateContent({
      model: this.modelId,
      config: {
        systemInstruction: VOICE_AND_TEXT_LOG_SYSTEM_PROMPT,
        responseMimeType: "application/json",
        temperature: 0.1
      },
      contents: [{ role: "user", parts }]
    });

    const rawText = response.text ?? '{"actions":[]}';
    const parsed = AgentActionBatchSchema.parse(JSON.parse(rawText));
    return parsed.actions;
  }
}
