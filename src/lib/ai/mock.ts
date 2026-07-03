import type {
  AIService,
  ChatInput,
  ChatResult,
  VerifyMinorInput,
  VerifyMinorResult,
} from "./types";

// ─────────────────────────────────────────────────────────────
// Mock AI service — rule-based, deterministic, no external calls.
// Mimics the shape of a real LLM-powered service so the rest of the
// app can be built against it. Swap for a real provider later.
// ─────────────────────────────────────────────────────────────

const MINOR_KEYWORDS = [
  "reset",
  "blink",
  "blinks",
  "flashing",
  "child lock",
  "latch",
  "tripped",
  "gfci",
  "breaker",
  "filter",
  "battery",
  "not starting",
  "won't start",
  "hum",
  "humming",
  "slow drain",
  "diy",
  "button",
  "panel",
];

const MAJOR_KEYWORDS = [
  "smoke",
  "sparking",
  "spark",
  "gas",
  "leak",
  "flooding",
  "flood",
  "burning",
  "shock",
  "electrocution",
  "fire",
  "burst",
  "sewage",
  "carbon monoxide",
  "no heat",
  "freezing",
];

function lower(s: string | null | undefined): string {
  return (s ?? "").toLowerCase();
}

function scoreMinor(input: VerifyMinorInput): { score: number; reasons: string[] } {
  const haystack = `${input.title} ${input.shortDescription} ${input.fullDescription}`.toLowerCase();
  let score = 40; // baseline
  const reasons: string[] = [];

  const minorHits = MINOR_KEYWORDS.filter((k) => haystack.includes(k));
  if (minorHits.length) {
    score += 12 * minorHits.length;
    reasons.push(`Detected fixable cues: ${minorHits.slice(0, 4).join(", ")}.`);
  }

  const majorHits = MAJOR_KEYWORDS.filter((k) => haystack.includes(k));
  if (majorHits.length) {
    score -= 35 * majorHits.length;
    reasons.push(`Safety/major risk signals: ${majorHits.slice(0, 4).join(", ")}.`);
  }

  // Short, specific descriptions tend to be more self-serveable.
  if (input.fullDescription.length < 60) {
    score += 8;
    reasons.push("Description is short and specific.");
  }
  if (input.fullDescription.length > 600) {
    score -= 6;
    reasons.push("Description is lengthy and may indicate complexity.");
  }

  if (input.flagReason) {
    score += 10;
    reasons.push(`Professional flag reason supports minor classification.`);
  }

  return { score: Math.max(0, Math.min(100, score)), reasons };
}

export const mockAIService: AIService = {
  async verifyMinor(input): Promise<VerifyMinorResult> {
    const { score, reasons } = scoreMinor(input);
    const verified = score >= 55;
    const confidence = Math.round(score) / 100;

    let suggestedFirstStep: string | undefined;
    if (verified) {
      suggestedFirstStep = suggestFirstStep(input);
    }

    return {
      verified,
      confidence,
      reasoning: verified
        ? `Likely a minor, self-serviceable issue. ${reasons.join(" ")}`
        : `Not confidently a minor issue — recommend an in-person visit. ${reasons.join(" ")}`,
      suggestedFirstStep,
    };
  },

  async chat(input: ChatInput): Promise<ChatResult> {
    const reply = buildReply(input);
    const recommendEscalation = /recommend.*professional|needs hands-on|cannot be fixed remotely/i.test(
      reply
    );
    return { reply, recommendEscalation };
  },
};

function suggestFirstStep(input: {
  title: string;
  fullDescription: string;
}): string {
  const h = `${input.title} ${input.fullDescription}`.toLowerCase();
  if (h.includes("gfci") || (h.includes("outlet") && h.includes("reset"))) {
    return "Press the RESET button on the outlet (same face as TEST). If it clicks in and power returns, the issue is resolved.";
  }
  if (h.includes("dishwasher") && (h.includes("blink") || h.includes("latch"))) {
    return "Open and firmly re-close the dishwasher door. Confirm you hear a solid click, then press and hold the Start button for 3 seconds.";
  }
  if (h.includes("drain")) {
    return "Place a bucket under the P-trap, unscrew the two slip-nuts, and clear any debris. Reassemble and run water.";
  }
  if (h.includes("hum") || h.includes("disposal")) {
    return "With the disposal OFF, insert a 1/4\" Allen wrench into the center socket under the unit and rock it back and forth to free the flywheel. Press the red reset button.";
  }
  if (h.includes("filter") || h.includes("airflow")) {
    return "Power off the unit, inspect/replace the air filter, and check that no supply vents are blocked.";
  }
  return "Gather the model number (usually on a sticker near the door/panel) and confirm the device has power and is not in a lock/standby mode.";
}

function buildReply(input: ChatInput): string {
  const msg = input.message.toLowerCase();

  if (/^(hi|hello|hey|help)\b/.test(msg) || msg.length < 2) {
    return (
      `Hi! I'm your AI troubleshooting assistant for "${input.title}". ` +
      `I can walk you through safe, step-by-step checks. To start: have you already tried power-cycling the device ` +
      `(unplug for 60 seconds, or flip the breaker off then on)? Reply "yes" or "no", or ask me anything specific.`
    );
  }

  if (msg.includes("yes") || msg.includes("power cycled") || msg.includes("unplugged")) {
    return (
      `Good. Next, let's check the basics:\n` +
      `1. Confirm there's no child lock or control-lock indicator lit.\n` +
      `2. Inspect the most common failure point for this category (${input.category}).\n` +
      `3. Note any blinking lights or beep patterns and tell me — they map to specific fault codes.\n\n` +
      `What do you see right now when you try to start it?`
    );
  }

  if (msg.includes("no") || msg.includes("haven't") || msg.includes("not yet")) {
    return (
      `Let's try that first — it resolves a surprising number of issues:\n` +
      `1. Unplug the device (or turn off its breaker) for a full 60 seconds.\n` +
      `2. Plug it back in / flip the breaker on.\n` +
      `3. Wait for it to initialize, then try the normal start sequence.\n\n` +
      `Tell me what happens.`
    );
  }

  // Diagnostic escalation path
  if (msg.includes("smoke") || msg.includes("sparking") || msg.includes("burning") || msg.includes("shock")) {
    return (
      `⚠️ Stop immediately. Smoke, sparking, burning smells, or shocks are serious safety hazards.\n` +
      `Cut power at the breaker now and do not attempt further repair. This needs hands-on service from a licensed professional — ` +
      `I recommend escalating this ticket.`
    );
  }

  if (msg.includes("still") || msg.includes("not working") || msg.includes("didn't work") || msg.includes("same")) {
    return (
      `Thanks for confirming. If the standard resets didn't help, the fault is likely internal (a component like a valve, sensor, capacitor, or board). ` +
      `That cannot be fixed remotely and I recommend escalating to your assigned professional. ` +
      `Would you like me to mark this ticket for an in-person visit?`
    );
  }

  // Default: give a tailored first step + invite specifics
  const first = suggestFirstStep(input);
  return (
    `Here's a safe first step for this kind of issue:\n\n${first}\n\n` +
    `If that doesn't resolve it, reply with what you observe (sounds, lights, error codes) and I'll refine the steps. ` +
    `If at any point you see smoke, sparks, or smell burning, stop and we'll escalate to a professional.`
  );
}
