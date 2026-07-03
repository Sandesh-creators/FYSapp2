// ─────────────────────────────────────────────────────────────
// AI Service contract
// ─────────────────────────────────────────────────────────────
// This interface decouples the app from any specific AI provider.
// The default implementation lives in mock.ts (rule-based, no API keys).
//
// To swap in a real provider (e.g. OpenAI), implement this interface
// in src/lib/ai/openai.ts and change the export in src/lib/ai/index.ts.
// No UI or business logic needs to change.
// ─────────────────────────────────────────────────────────────

export type AiRole = "user" | "assistant" | "system";

export interface AiMessage {
  role: AiRole;
  content: string;
  ts?: string;
}

export interface VerifyMinorInput {
  ticketId: string;
  ticketNumber: string;
  title: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  /** the professional's reason for flagging it minor, if any */
  flagReason?: string | null;
}

export interface VerifyMinorResult {
  /** true when the AI agrees the issue can be auto-troubleshooted */
  verified: boolean;
  confidence: number; // 0..1
  reasoning: string;
  suggestedFirstStep?: string;
}

export interface ChatInput {
  ticketId: string;
  ticketNumber: string;
  title: string;
  category: string;
  fullDescription: string;
  /** prior conversation */
  history: AiMessage[];
  /** the customer's new message */
  message: string;
}

export interface ChatResult {
  reply: string;
  /** whether the AI now recommends escalating to a human professional */
  recommendEscalation: boolean;
}

export interface AIService {
  verifyMinor(input: VerifyMinorInput): Promise<VerifyMinorResult>;
  chat(input: ChatInput): Promise<ChatResult>;
}
