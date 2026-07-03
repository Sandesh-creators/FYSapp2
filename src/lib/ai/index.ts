import type { AIService } from "./types";
import { mockAIService } from "./mock";

// ─────────────────────────────────────────────────────────────
// Active AI service. Default: the mock implementation.
//
// To use a real provider:
//   1. Implement `AIService` in, e.g., ./openai.ts
//   2. Import it here and swap the export below.
// ─────────────────────────────────────────────────────────────

export const aiService: AIService = mockAIService;

export type { AIService, AiMessage, ChatResult, VerifyMinorResult } from "./types";
