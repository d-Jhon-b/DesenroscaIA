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
    const messages: Array<{ role: 'system' | 'user'; content: string }> = [
      { role: 'system', content: TRIAGE_SYSTEM_PROMPT },
      {
        role: 'user',
        content: buildTriageUserMessage(
          rawText,
          options?.caveats,
          requestedContext
        ),
      },
    ];

    let content = '';

    try {
      const completion = await client.chat.completions.create({
        model: env.GROQ_MODEL,
        temperature: 0.2,
        max_tokens: 8192,
        response_format: { type: 'json_object' },
        messages,
      });
      content = completion.choices[0]?.message?.content ?? '';
    } catch (firstError) {
      const errMsg =
        firstError instanceof Error ? firstError.message : String(firstError);
      if (errMsg.includes('json_validate_failed') || errMsg.includes('400')) {
        console.warn(
          '[GroqAiProvider] json_validate_failed detectado com response_format; tentando novamente sem response_format estrito e com max_tokens=8192...'
        );
        const fallbackCompletion = await client.chat.completions.create({
          model: env.GROQ_MODEL,
          temperature: 0.2,
          max_tokens: 8192,
          messages,
        });
        content = fallbackCompletion.choices[0]?.message?.content ?? '';
      } else {
        throw firstError;
      }
    }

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
