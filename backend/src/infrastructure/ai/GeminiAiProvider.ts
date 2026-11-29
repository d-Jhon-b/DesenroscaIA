import { GoogleGenAI } from '@google/genai';
import type {
  AiTriageOptions,
  AiTriageResult,
  IAiTriageProvider,
} from '../../application/ports/IAiTriageProvider';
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

    const client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    const response = await client.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: buildTriageUserMessage(rawText, options?.caveats),
      config: {
        systemInstruction: TRIAGE_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const content = response.text ?? '';
    const demandas = parseAiTriageResponse(content);

    return {
      provider: `${this.name}:${env.GEMINI_MODEL}`,
      demandas,
    };
  }
}
