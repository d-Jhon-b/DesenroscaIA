import type {
  IEmailService,
  SendDeadlineAlertEmailInput,
  SendTriageSummaryEmailInput,
} from '../../application/ports/IEmailService';
import type { DashboardDeadlineItem } from '../../domain/repositories/ITriageRepository';
import { env } from '../config/env';

const BREVO_SMTP_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDateBr(date: Date): string {
  return date.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function urgencyBadgeStyle(urgencia: string): string {
  if (urgencia === 'Alta') {
    return 'background:#fee2e2;color:#991b1b;border:1px solid #fecaca;';
  }
  if (urgencia === 'Média') {
    return 'background:#fef3c7;color:#92400e;border:1px solid #fde68a;';
  }
  return 'background:#dcfce7;color:#166534;border:1px solid #bbf7d0;';
}

function wrapEmailLayout(title: string, subtitle: string, bodyHtml: string, ctaUrl: string, ctaLabel: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
<body style="margin:0;padding:24px 12px;background:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #27272a;">
    <tr>
      <td style="background:#18181b;padding:22px 24px;border-bottom:3px solid #dc2626;">
        <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#ef4444;">DesenroscaIA</div>
        <h1 style="margin:6px 0 4px;font-size:20px;line-height:1.3;color:#ffffff;">${escapeHtml(title)}</h1>
        <p style="margin:0;font-size:13px;color:#d4d4d8;">${escapeHtml(subtitle)}</p>
      </td>
    </tr>
    <tr>
      <td style="padding:22px 24px;">
        ${bodyHtml}
        <div style="margin-top:24px;text-align:center;">
          <a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#dc2626;color:#ffffff;font-weight:700;font-size:14px;text-decoration:none;">
            ${escapeHtml(ctaLabel)}
          </a>
        </div>
      </td>
    </tr>
    <tr>
      <td style="padding:14px 24px;background:#f4f4f5;font-size:12px;color:#52525b;text-align:center;">
        Você recebeu este e-mail porque ativou os alertas do DesenroscaIA no seu Perfil.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderDeadlineList(heading: string, items: DashboardDeadlineItem[], accentColor: string): string {
  if (items.length === 0) return '';
  const rows = items
    .map(
      (item) => `
      <li style="margin:0 0 10px;padding:10px 12px;border-radius:10px;background:#fafafa;border:1px solid #e4e4e7;border-left:3px solid ${accentColor};list-style:none;">
        <div style="font-weight:700;font-size:14px;color:#18181b;">${escapeHtml(item.titulo)}</div>
        <div style="margin-top:4px;font-size:12px;color:#52525b;">
          Triagem: <strong>${escapeHtml(item.triageTitle)}</strong> • Urgência: <strong>${escapeHtml(item.urgencia)}</strong> • Prazo: <strong>${formatDateBr(item.dueDate)}</strong>
        </div>
      </li>`
    )
    .join('');

  return `
    <h2 style="margin:16px 0 8px;font-size:15px;color:${accentColor};">${escapeHtml(heading)}</h2>
    <ul style="margin:0;padding:0;">${rows}</ul>
  `;
}

export class BrevoEmailService implements IEmailService {
  private readonly apiKey: string;
  private readonly senderEmail: string;
  private readonly senderName: string;

  constructor(
    apiKey: string = env.PRIVATE_API_BREVO_KEY || env.BREVO_API_KEY,
    senderEmail: string = env.BREVO_SENDER_EMAIL,
    senderName: string = env.BREVO_SENDER_NAME
  ) {
    this.apiKey = apiKey.trim();
    this.senderEmail = senderEmail.trim();
    this.senderName = senderName.trim() || 'DesenroscaIA';
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey && this.senderEmail);
  }

  private async dispatch(payload: {
    toEmail: string;
    toName: string;
    subject: string;
    htmlContent: string;
  }): Promise<boolean> {
    if (!this.isConfigured()) {
      console.info(
        '[BrevoEmailService] Envio ignorado: PRIVATE_API_BREVO_KEY ou BREVO_SENDER_EMAIL não configurados.'
      );
      return false;
    }

    const response = await fetch(BREVO_SMTP_ENDPOINT, {
      method: 'POST',
      headers: {
        'api-key': this.apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: this.senderName,
          email: this.senderEmail,
        },
        to: [
          {
            email: payload.toEmail,
            name: payload.toName,
          },
        ],
        subject: payload.subject,
        htmlContent: payload.htmlContent,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      console.error(
        `[BrevoEmailService] Falha HTTP ${response.status} ao enviar e-mail:`,
        errorText.slice(0, 240)
      );
      return false;
    }

    return true;
  }

  public async sendTriageSummaryEmail(
    input: SendTriageSummaryEmailInput
  ): Promise<boolean> {
    const itemsHtml = input.triage.demands
      .slice(0, 10)
      .map(
        (demand) => `
        <li style="margin:0 0 10px;padding:10px 12px;border-radius:10px;background:#fafafa;border:1px solid #e4e4e7;list-style:none;">
          <div style="font-weight:700;font-size:14px;color:#18181b;">${escapeHtml(demand.titulo)}</div>
          <div style="margin-top:5px;">
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;${urgencyBadgeStyle(demand.urgencia)}">${escapeHtml(demand.urgencia)}</span>
            <span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:#f4f4f5;color:#3f3f46;">Esforço ${escapeHtml(demand.esforco)}</span>
            ${
              demand.dueDate
                ? `<span style="display:inline-block;margin-left:6px;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:600;background:#fef2f2;color:#991b1b;">Prazo: ${formatDateBr(demand.dueDate)}</span>`
                : ''
            }
          </div>
          <div style="margin-top:6px;font-size:12px;color:#52525b;"><strong>Próximo passo:</strong> ${escapeHtml(demand.proximoPasso)}</div>
        </li>`
      )
      .join('');

    const caveatsHtml = input.triage.caveats
      ? `<div style="margin-bottom:14px;padding:10px 12px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;font-size:12px;color:#7f1d1d;"><strong>Ressalvas aplicadas:</strong> ${escapeHtml(input.triage.caveats)}</div>`
      : '';

    const bodyHtml = `
      <p style="margin:0 0 12px;font-size:14px;color:#3f3f46;">Olá, <strong>${escapeHtml(input.toName)}</strong>! Sua nova triagem foi organizada com <strong>${input.triage.demands.length}</strong> demandas priorizadas:</p>
      ${caveatsHtml}
      <ul style="margin:0;padding:0;">${itemsHtml}</ul>
    `;

    const triageUrl = `${input.appUrl.replace(/\/$/, '')}/triages/${input.triage.id}`;

    return this.dispatch({
      toEmail: input.toEmail,
      toName: input.toName,
      subject: `DesenroscaIA: Resumo da triagem "${input.triage.title}"`,
      htmlContent: wrapEmailLayout(
        input.triage.title,
        `Contexto: ${input.triage.contextType} • Provedor: ${input.triage.aiProvider}`,
        bodyHtml,
        triageUrl,
        'Abrir triagem no DesenroscaIA'
      ),
    });
  }

  public async sendDeadlineAlertEmail(
    input: SendDeadlineAlertEmailInput
  ): Promise<boolean> {
    const overdueHtml = renderDeadlineList(
      `Demandas vencidas (${input.overdueItems.length})`,
      input.overdueItems,
      '#dc2626'
    );
    const upcomingHtml = renderDeadlineList(
      `Vencendo em breve (${input.upcomingItems.length})`,
      input.upcomingItems,
      '#d97706'
    );

    const introHtml =
      input.overdueItems.length === 0 && input.upcomingItems.length === 0
        ? `<p style="margin:0;font-size:14px;color:#3f3f46;">Olá, <strong>${escapeHtml(input.toName)}</strong>! Você tem <strong>${input.pendingTotal}</strong> demanda(s) pendente(s) no momento e nenhuma com prazo vencido ou crítico nas próximas 48h.</p>`
        : `<p style="margin:0 0 8px;font-size:14px;color:#3f3f46;">Olá, <strong>${escapeHtml(input.toName)}</strong>! Aqui está o resumo dos seus prazos prioritários no DesenroscaIA (total de <strong>${input.pendingTotal}</strong> pendentes):</p>`;

    const dashboardUrl = `${input.appUrl.replace(/\/$/, '')}/dashboard`;

    return this.dispatch({
      toEmail: input.toEmail,
      toName: input.toName,
      subject:
        input.overdueItems.length > 0
          ? `DesenroscaIA: ${input.overdueItems.length} demanda(s) vencida(s) aguardando ação`
          : 'DesenroscaIA: Resumo de prazos e prioridades',
      htmlContent: wrapEmailLayout(
        'Resumo de Prazos e Prioridades',
        'Acompanhamento automático das suas demandas',
        `${introHtml}${overdueHtml}${upcomingHtml}`,
        dashboardUrl,
        'Abrir meu Painel'
      ),
    });
  }
}
