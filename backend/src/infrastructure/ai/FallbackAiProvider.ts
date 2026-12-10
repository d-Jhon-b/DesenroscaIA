import type {
  AiTriageOptions,
  AiTriageResult,
  IAiTriageProvider,
} from '../../application/ports/IAiTriageProvider';
import {
  DomainError,
  ValidationDomainError,
} from '../../domain/errors/DomainError';
import { env } from '../config/env';
import {
  assertSafeAiOutput,
  assertSafeAndInScopeInput,
  sanitizeProviderErrorForClient,
} from './AiSecurityGuard';
import { enrichDemandsWithSourceDetails } from './enrichDemandDetails';
import {
  classifyProviderError,
  ProviderCircuitBreaker,
} from './ProviderCircuitBreaker';

export interface ConfigurableAiProvider extends IAiTriageProvider {
  isConfigured(): boolean;
}

export class FallbackAiProvider implements IAiTriageProvider {
  public readonly name = 'fallback-orchestrator';

  constructor(
    private readonly geminiProvider: ConfigurableAiProvider,
    private readonly groqProvider: ConfigurableAiProvider,
    private readonly mockProvider: IAiTriageProvider,
    private readonly circuitBreaker: ProviderCircuitBreaker = new ProviderCircuitBreaker(),
    private readonly primaryProvider: 'gemini' | 'groq' = env.AI_PRIMARY_PROVIDER,
    private readonly geminiFastProvider: ConfigurableAiProvider | null = null
  ) {}

  private async runSingleProvider(
    provider: ConfigurableAiProvider,
    rawText: string,
    options?: AiTriageOptions
  ): Promise<AiTriageResult> {
    if (!provider.isConfigured()) {
      console.warn(
        `[FallbackAiProvider] Provedor "${provider.name}" selecionado, mas sem chave configurada.`
      );
      throw new ValidationDomainError(
        'O provedor de IA selecionado não está disponível no momento. Escolha o modo Automático ou o Modo Demo.',
        'AI_PROVIDER_NOT_CONFIGURED'
      );
    }

    if (this.circuitBreaker.isOpen(provider.name)) {
      const remaining = this.circuitBreaker.getRemainingCooldownSeconds(
        provider.name
      );
      throw new DomainError(
        `Este provedor de IA está temporariamente em pausa de proteção (${remaining}s restantes). Tente o modo Automático, outro provedor ou o Modo Demo.`,
        'AI_PROVIDER_CIRCUIT_OPEN'
      );
    }

    try {
      const rawResult = await provider.triage(rawText, options);
      const result: AiTriageResult = {
        ...rawResult,
        demandas: enrichDemandsWithSourceDetails(rawText, rawResult.demandas),
      };
      assertSafeAiOutput(result);
      this.circuitBreaker.recordSuccess(provider.name);
      return result;
    } catch (error) {
      const classification = classifyProviderError(error);
      if (classification.shouldOpenCircuit) {
        const reason = error instanceof Error ? error.message : String(error);
        this.circuitBreaker.open(provider.name, reason);
        console.warn(
          `[CircuitBreaker] Disjuntor ABERTO para "${provider.name}" por 15 minutos devido a erro de disponibilidade/cota.`
        );
      }

      if (error instanceof DomainError) {
        throw error;
      }

      console.error(`[FallbackAiProvider] Falha no provedor ${provider.name}:`, error);
      throw new DomainError(
        'Não foi possível processar a triagem com o provedor selecionado no momento. Tente o modo Automático ou o Modo Demo.',
        'AI_PROVIDER_UNAVAILABLE'
      );
    }
  }

  public async triage(
    rawText: string,
    options?: AiTriageOptions
  ): Promise<AiTriageResult> {
    assertSafeAndInScopeInput(rawText, options?.caveats);

    const mode = options?.mode ?? 'auto';
    if (mode === 'demo') {
      const demoResult = await this.mockProvider.triage(rawText, options);
      assertSafeAiOutput(demoResult);
      return demoResult;
    }

    if (mode === 'gemini-fast') {
      return this.runSingleProvider(
        this.geminiFastProvider ?? this.geminiProvider,
        rawText,
        options
      );
    }

    if (mode === 'gemini') {
      return this.runSingleProvider(this.geminiProvider, rawText, options);
    }

    if (mode === 'groq') {
      return this.runSingleProvider(this.groqProvider, rawText, options);
    }

    const geminiChain: ConfigurableAiProvider[] = this.geminiFastProvider
      ? [this.geminiFastProvider, this.geminiProvider]
      : [this.geminiProvider];

    const orderedProviders: ConfigurableAiProvider[] =
      this.primaryProvider === 'groq'
        ? [this.groqProvider, ...geminiChain]
        : [...geminiChain, this.groqProvider];

    const configuredProviders = orderedProviders.filter((p) => p.isConfigured());
    if (configuredProviders.length === 0) {
      const demoResult = await this.mockProvider.triage(rawText, options);
      assertSafeAiOutput(demoResult);
      return demoResult;
    }

    const safeErrors: string[] = [];

    for (const provider of configuredProviders) {
      if (this.circuitBreaker.isOpen(provider.name)) {
        const remaining = this.circuitBreaker.getRemainingCooldownSeconds(
          provider.name
        );
        console.info(
          `[CircuitBreaker] Pulando "${provider.name}" (disjuntor aberto por mais ${remaining}s).`
        );
        safeErrors.push(`${provider.name}: em pausa de proteção (${remaining}s)`);
        continue;
      }

      try {
        const rawResult = await provider.triage(rawText, options);
        const result: AiTriageResult = {
          ...rawResult,
          demandas: enrichDemandsWithSourceDetails(rawText, rawResult.demandas),
        };
        assertSafeAiOutput(result);
        this.circuitBreaker.recordSuccess(provider.name);
        return result;
      } catch (error) {
        const classification = classifyProviderError(error);

        if (classification.shouldOpenCircuit) {
          const reason = error instanceof Error ? error.message : String(error);
          this.circuitBreaker.open(provider.name, reason);
          console.warn(
            `[CircuitBreaker] Disjuntor ABERTO para "${provider.name}" por 15 minutos.`
          );
        }

        if (classification.shouldFailFast) {
          console.warn(
            `[FailFast] Abortando fallback após erro de validação/domínio em "${provider.name}" para evitar consumo duplo de tokens.`
          );
          if (error instanceof DomainError) {
            throw error;
          }
          console.error(
            `[FallbackAiProvider] Erro de processamento em "${provider.name}":`,
            error
          );
          throw new DomainError(
            'Não foi possível estruturar a triagem para este texto. Tente ajustar a descrição ou usar o Modo Demo.',
            'AI_PROVIDER_VALIDATION_ERROR'
          );
        }

        console.error(
          `[FallbackAiProvider] Erro de disponibilidade em "${provider.name}", tentando próximo provedor se disponível:`,
          error
        );
        safeErrors.push(
          `${provider.name}: ${sanitizeProviderErrorForClient(error)}`
        );
      }
    }

    console.error(
      `[FallbackAiProvider] Todos os provedores indisponíveis: ${safeErrors.join(' | ')}`
    );
    throw new DomainError(
      'Os serviços de IA estão temporariamente indisponíveis no momento. Tente novamente em instantes ou utilize o Modo Demo.',
      'AI_PROVIDER_UNAVAILABLE'
    );
  }
}
