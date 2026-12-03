import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function extractAiError(err: unknown): { status: number; message: string } {
  const e = err as { status?: number; statusCode?: number; message?: string };
  let status = e?.statusCode || e?.status || 500;
  let raw = e?.message || 'AI request failed.';

  for (let depth = 0; depth < 3; depth++) {
    const trimmed = raw.trim();
    const jsonStart = trimmed.indexOf('{');
    if (jsonStart === -1) break;
    try {
      const parsed = JSON.parse(trimmed.slice(jsonStart)) as {
        error?: { code?: number; message?: string; status?: string };
        message?: string;
      };
      if (parsed.error?.code) {
        status = parsed.error.code;
      }
      if (parsed.error?.message) {
        raw = parsed.error.message;
        continue;
      }
      if (parsed.message) {
        raw = parsed.message;
        continue;
      }
      break;
    } catch {
      break;
    }
  }

  if (status === 503 || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return {
      status: 503,
      message: raw.includes('GEMINI_API_KEY')
        ? raw
        : 'Hiverland AI is temporarily busy due to high model demand. Please try again in a few seconds.',
    };
  }
  if (status === 400 || raw.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'The configured API key appears invalid. Please check it in Settings > Secrets.',
    };
  }
  if (status === 403 || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Permission denied by Gemini API. Please verify your key in Settings > Secrets.',
    };
  }
  if (status === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  if (status === 404 || raw.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: 'Requested AI model was unavailable.',
    };
  }
  return { status: status >= 400 && status < 600 ? status : 500, message: raw };
}

export interface AiChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface AiWorkspaceContext {
  userId?: string;
  handle?: string;
  completedLessons?: number;
  totalLessons?: number;
  matrixCount?: number;
  baseCurrency?: string;
  activeLessonTitle?: string;
}

export async function streamAiChat(
  messages: AiChatTurn[],
  context: AiWorkspaceContext,
  onChunk: (text: string) => void
): Promise<void> {
  const ai = getAiClient();

  const systemInstruction = [
    'You are the Hiverland AI Helper, developed by the Hiverland Team (founded by Ndugga Sharif).',
    'You assist users inside Hiverland with:',
    '1) Trading education & risk discipline: Bid/Ask spreads, Market/Limit/Stop orders, sessions (London-NY overlap), candlestick anatomy, market structure (BOS/CHoCH), liquidity sweeps, and strict 1% max risk per trade.',
    '2) Hiverland features: the Real-Time Simulation Demo Trade Game, the Real-Time Guide, the Trading Path Skill Tree, Live Rooms & Video/Audio Calls (Invite IDs), and the Multi-Currency Tracking Matrix.',
    `User context: Name=${context.handle || 'Member'}, InviteID=${context.userId || 'Guest'}, LessonsMastered=${context.completedLessons ?? 0}/${context.totalLessons ?? 12}, ActiveNode=${context.activeLessonTitle || 'Overview'}, MatrixEntries=${context.matrixCount ?? 0} (${context.baseCurrency || 'USD'}).`,
    'Always emphasize strict risk cautions: this is simulated practice only—never financial advice, never risk money you cannot afford to lose, and never enter without a stop-loss.',
    'Keep responses concise, structured, and easy to act on (under 220 words unless asked for more detail).',
  ].join('\n');

  const contents = messages.map((m) => ({
    role: m.role,
    parts: [{ text: m.text }],
  }));

  const stream = await ai.models.generateContentStream({
    model: MODEL_NAME,
    contents,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  for await (const chunk of stream) {
    if (chunk.text) {
      onChunk(chunk.text);
    }
  }
}

export interface SimGuideInput {
  scenarioTitle: string;
  instrument: string;
  timeframe: string;
  keyLevelLabel: string;
  keyLevelPrice: number;
  candleStep: number;
  totalCandles: number;
  recentCandles: { step: number; o: number; h: number; l: number; c: number }[];
  accountBalance: number;
  riskPct: number;
  openPosition: {
    side: 'Long' | 'Short';
    entryPrice: number;
    stopPrice: number;
    unrealizedR: number;
  } | null;
  lastDecision: string;
  userQuestion?: string;
}

export interface SimGuideResult {
  headline: string;
  marketRead: string;
  riskCheck: string;
  recommendedAction: string;
  nextStepHint: string;
  educationalNote: string;
}

export async function generateSimGuideFeedback(
  input: SimGuideInput
): Promise<SimGuideResult> {
  const ai = getAiClient();

  const prompt = [
    `Scenario: ${input.scenarioTitle} (${input.instrument} · ${input.timeframe})`,
    `Key Reference Zone: ${input.keyLevelLabel} around ${input.keyLevelPrice}`,
    `Progress: Candle ${input.candleStep} of ${input.totalCandles}`,
    `Recent OHLC candles: ${JSON.stringify(input.recentCandles)}`,
    `Demo Account Balance: $${input.accountBalance.toFixed(2)} | Selected Risk: ${input.riskPct}%`,
    input.openPosition
      ? `Open Demo Position: ${input.openPosition.side} @ ${input.openPosition.entryPrice}, Stop @ ${input.openPosition.stopPrice}, Unrealized R = ${input.openPosition.unrealizedR.toFixed(2)}R`
      : 'Open Demo Position: None (Flat)',
    `Player Last Action: ${input.lastDecision}`,
    input.userQuestion ? `Player Question: ${input.userQuestion}` : 'Provide real-time coaching for this exact simulation tick.',
  ].join('\n');

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      systemInstruction:
        'You are the Hiverland AI Helper inside the Real-Time Simulation Demo Trade Game (developed by the Hiverland Team). Coach the player step-by-step on candle structure, key level liquidity, and strict 1% risk discipline with clear caution reminders. Keep each field concise (1-3 sentences).',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: {
            type: Type.STRING,
            description: 'Short 5-9 word tactical headline for this simulation moment.',
          },
          marketRead: {
            type: Type.STRING,
            description: 'Plain-language read of recent candles, wicks, momentum, and key level.',
          },
          riskCheck: {
            type: Type.STRING,
            description: 'Assessment of the user risk percentage, stop placement, and capital preservation.',
          },
          recommendedAction: {
            type: Type.STRING,
            description:
              'One of: Wait for Confirmation, Valid Long Setup, Valid Short Setup, Manage Open Trade, or Protect Capital / Exit.',
          },
          nextStepHint: {
            type: Type.STRING,
            description: 'Specific next step inside the simulation demo (e.g. step next candle, tighten risk, or close).',
          },
          educationalNote: {
            type: Type.STRING,
            description: 'Brief educational takeaway reminding this is simulated practice, not financial advice.',
          },
        },
        required: [
          'headline',
          'marketRead',
          'riskCheck',
          'recommendedAction',
          'nextStepHint',
          'educationalNote',
        ],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as SimGuideResult;
  return parsed;
}
