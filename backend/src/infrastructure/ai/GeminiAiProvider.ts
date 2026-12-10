import { GoogleGenAI } from '@google/genai';
import type {
  AiTriageOptions,
  AiTriageResult,
  IAiTriageProvider,
} from '../../application/ports/IAiTriageProvider';
import { TriageContext } from '../../domain/value-objects/TriageContext';
import { env } from '../config/env';
import { parseAiTriageResponse } from './parseAiResponse';
import { buildTriageUserMessage, TRIAGE_SYSTEM_PROMPT } from './prompts';

export class GeminiAiProvider implements IAiTriageProvider {
  public readonly name: string;
  private readonly model: string;

  constructor(model: string = env.GEMINI_MODEL, providerName: string = 'gemini') {
    this.model = model;
    this.name = providerName;
  }

  public isConfigured(): boolean {
    return Boolean(env.GEMINI_API_KEY && this.model);
  }

  public async triage(
    rawText: string,
    options?: AiTriageOptions
  ): Promise<AiTriageResult> {
    if (!env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY não configurada.');
    }

    const requestedContext = options?.contextType ?? 'AUTO';
    const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const response = await client.models.generateContent({
      model: this.model,
      contents: buildTriageUserMessage(rawText, options?.caveats, requestedContext),
      config: {
        systemInstruction: TRIAGE_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        temperature: 0.2,
        maxOutputTokens: 8192,
      },
    });

    const content = response.text ?? '';
    const parsed = parseAiTriageResponse(content);
    const resolvedContext =
      requestedContext !== 'AUTO'
        ? TriageContext.create(requestedContext).toString()
        : (parsed.contextType ?? TriageContext.inferFromText(rawText).toString());

    return {
      provider: `${this.name}:${this.model}`,
      contextType: resolvedContext,
      demandas: parsed.demandas,
    };
  }
}
