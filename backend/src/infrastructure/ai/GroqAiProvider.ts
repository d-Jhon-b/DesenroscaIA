import Groq from 'groq-sdk';
import type {
  AiTriageOptions,
  AiTriageResult,
  IAiTriageProvider,
} from '../../application/ports/IAiTriageProvider';
import { TriageContext } from '../../domain/value-objects/TriageContext';
import { env } from '../config/env';
import { parseAiTriageResponse } from './parseAiResponse';
import { buildTriageUserMessage, TRIAGE_SYSTEM_PROMPT } from './prompts';

export class GroqAiProvider implements IAiTriageProvider {
  public readonly name = 'groq';

  public isConfigured(): boolean {
    return Boolean(env.GROQ_API_KEY);
  }

  public async triage(
    rawText: string,
    options?: AiTriageOptions
  ): Promise<AiTriageResult> {
    if (!env.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY não configurada.');
    }

    const requestedContext = options?.contextType ?? 'AUTO';
    const client = new Groq({ apiKey: env.GROQ_API_KEY });
    const completion = await client.chat.completions.create({
      model: env.GROQ_MODEL,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: TRIAGE_SYSTEM_PROMPT },
        {
          role: 'user',
          content: buildTriageUserMessage(rawText, options?.caveats, requestedContext),
        },
      ],
    });

    const content = completion.choices[0]?.message?.content ?? '';
    const parsed = parseAiTriageResponse(content);
    const resolvedContext =
      requestedContext !== 'AUTO'
        ? TriageContext.create(requestedContext).toString()
        : (parsed.contextType ?? TriageContext.inferFromText(rawText).toString());

    return {
      provider: `${this.name}:${env.GROQ_MODEL}`,
      contextType: resolvedContext,
      demandas: parsed.demandas,
    };
  }
}
