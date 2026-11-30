import { NotFoundDomainError } from '../../../domain/errors/DomainError';
import type { ITriageRepository } from '../../../domain/repositories/ITriageRepository';

export class ExportTriageMarkdownUseCase {
  constructor(private readonly triageRepository: ITriageRepository) {}

  public async execute(triageId: string, userId: string): Promise<{
    filename: string;
    markdown: string;
  }> {
    const triage = await this.triageRepository.findByIdForUser(triageId, userId);
    if (!triage) {
      throw new NotFoundDomainError('Triagem não encontrada.');
    }

    const lines: string[] = [
      `# ${triage.title}`,
      '',
      `> Gerado pelo **DesenroscaIA** em ${triage.createdAt.toISOString()} • Contexto: \`${triage.contextType}\` • Provedor: \`${triage.aiProvider}\``,
      '',
    ];

    if (triage.caveats) {
      lines.push(`**Ressalvas / Critérios de prioridade:** ${triage.caveats}`, '');
    }

    lines.push('## Checklist de Demandas Priorizadas', '');

    for (const demand of triage.demands) {
      const check = demand.concluida ? 'x' : ' ';
      const dueLabel = demand.dueDate
        ? ` | Prazo: ${demand.dueDate.toISOString().slice(0, 10)}`
        : '';
      lines.push(
        `- [${check}] **[${demand.urgencia} | ${demand.esforco} | ${demand.categoria}${dueLabel}]** ${demand.titulo}`
      );
      lines.push(`  - **Próximo passo:** ${demand.proximoPasso}`);
      lines.push(`  - **Justificativa:** ${demand.justificativa}`);
      if (demand.detalhes) {
        lines.push(`  - **Detalhes:** ${demand.detalhes.replace(/\n/g, '\n    ')}`);
      }
    }

    const safeSlug = triage.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50);

    return {
      filename: `${safeSlug || 'triagem'}.md`,
      markdown: lines.join('\n'),
    };
  }
}
