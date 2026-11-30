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
  public readonly name = 'gemini';

  public isConfigured(): boolean {
    return Boolean(env.GEMINI_API_KEY);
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
      model: env.GEMINI_MODEL,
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
      provider: `${this.name}:${env.GEMINI_MODEL}`,
      contextType: resolvedContext,
      demandas: parsed.demandas,
    };
  }
}
