import type {
  AiTriageOptions,
  AiTriageResult,
  IAiTriageProvider,
} from '../../application/ports/IAiTriageProvider';
import { DomainError } from '../../domain/errors/DomainError';
import type { GeminiAiProvider } from './GeminiAiProvider';
import type { GroqAiProvider } from './GroqAiProvider';
import type { MockAiProvider } from './MockAiProvider';

export class FallbackAiProvider implements IAiTriageProvider {
  public readonly name = 'fallback-orchestrator';

  constructor(
    private readonly geminiProvider: GeminiAiProvider,
    private readonly groqProvider: GroqAiProvider,
    private readonly mockProvider: MockAiProvider
  ) {}

  public async triage(
    rawText: string,
    options?: AiTriageOptions
  ): Promise<AiTriageResult> {
    const mode = options?.mode ?? 'auto';
    if (mode === 'demo') {
      return this.mockProvider.triage(rawText, options);
    }

    const errors: string[] = [];

    if (this.geminiProvider.isConfigured()) {
      try {
        return await this.geminiProvider.triage(rawText, options);
      } catch (error) {
        errors.push(
          `Gemini: ${error instanceof Error ? error.message : 'erro desconhecido'}`
        );
      }
    }

    if (this.groqProvider.isConfigured()) {
      try {
        return await this.groqProvider.triage(rawText, options);
      } catch (error) {
        errors.push(
          `Groq: ${error instanceof Error ? error.message : 'erro desconhecido'}`
        );
      }
    }

    if (errors.length === 0) {
      return this.mockProvider.triage(rawText, options);
    }

    throw new DomainError(
      `Falha ao processar triagem com os provedores de IA (${errors.join(' | ')}). Tente novamente ou utilize o modo Demo.`,
      'AI_PROVIDER_UNAVAILABLE'
    );
  }
}
