import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailtrapClient } from 'mailtrap';
import nodemailer, { type Transporter } from 'nodemailer';
import { DocumentStatus } from '../../common/enums/document-status.enum';

type RequestEmailDetails = {
  reference: string;
  serviceTitle: string;
  packTitle: string;
  loginUrl: string;
};

type StepperAccountEmailDetails = {
  reference: string;
  serviceTitle: string;
  packTitle: string;
  resetUrl: string;
  expiresAt: Date;
  isNewClient: boolean;
};

type PendingPaymentAdminDetails = {
  reference: string;
  serviceTitle: string;
  packTitle: string;
  customerEmail: string;
  customerPhone?: string | null;
  createdAt: Date;
};

type DocumentEmailDetails = {
  reference: string;
  title: string;
  message?: string;
  status?: DocumentStatus;
  rejectionReason?: string | null;
};

type AdminDocumentUploadedDetails = {
  reference: string;
  title: string;
  customerEmail: string;
};

type EmailPayload = {
  to: string;
  subject: string;
  text?: string;
  html?: string;
};

type EmailDetail = {
  label: string;
  value?: string | number | Date | null;
};

type EmailAction = {
  label: string;
  url: string;
};

type TransactionalEmailOptions = {
  preheader: string;
  eyebrow?: string;
  title: string;
  intro?: string[];
  details?: EmailDetail[];
  cta?: EmailAction;
  notice?: string;
  closing?: string;
};

type RenderedEmail = {
  html: string;
  text: string;
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly client?: MailtrapClient;
  private readonly transporter?: Transporter;
  private readonly provider: 'smtp' | 'mailtrap';

  constructor(private readonly config: ConfigService) {
    this.provider = this.config.get<'smtp' | 'mailtrap'>('mail.provider') ?? 'smtp';
    const token = this.config.get<string>('mail.apiToken');
    const disabled = this.config.get<boolean>('mail.disabled');

    if (this.provider === 'mailtrap' && token && !disabled) {
      this.client = new MailtrapClient({ token });
    }

    if (this.provider === 'smtp' && !disabled) {
      const host = this.config.get<string>('mail.smtp.host');
      const user = this.config.get<string>('mail.smtp.user');
      const password = this.config.get<string>('mail.smtp.password');

      if (host && user && password) {
        this.transporter = nodemailer.createTransport({
          host,
          port: this.config.get<number>('mail.smtp.port') ?? 587,
          secure: this.config.get<boolean>('mail.smtp.secure') ?? false,
          auth: {
            user,
            pass: password,
          },
        });
      }
    }

    this.logger.log(`Provider email utilisé: ${this.provider}`);
  }

  async sendEmail(to: string, subject: string, html: string) {
    return this.send({ to, subject, html, text: this.htmlToText(html) });
  }

  async sendAccountCreated(to: string) {
    const loginUrl = this.frontendUrl('/login');
    const email = this.renderTransactionalEmail({
      preheader: 'Votre espace client LegalGo est prêt.',
      eyebrow: 'Espace client',
      title: 'Votre espace client LegalGo est prêt',
      intro: [
        'Bienvenue chez LegalGo.',
        'Votre compte client a été créé. Vous recevrez un lien sécurisé pour définir votre mot de passe.',
      ],
      details: [
        { label: 'Email de connexion', value: to },
        { label: 'Espace client', value: loginUrl },
      ],
      cta: { label: 'Accéder à mon espace', url: loginUrl },
      closing: 'L’équipe LegalGo reste disponible si vous avez besoin d’assistance.',
    });

    return this.send({
      to,
      subject: 'Votre espace client LegalGo est prêt',
      ...email,
    });
  }

  async sendTemporaryAccess(to: string, _temporaryPassword: string, details?: RequestEmailDetails) {
    const loginUrl = details?.loginUrl ?? this.config.get<string>('app.frontendUrl') ?? '';
    const email = this.renderTransactionalEmail({
      preheader: details
        ? `Votre accès LegalGo pour le dossier ${details.reference} est prêt.`
        : 'Votre accès LegalGo sécurisé est prêt.',
      eyebrow: 'Accès sécurisé',
      title: 'Votre accès LegalGo sécurisé',
      intro: [
        'Bienvenue chez LegalGo.',
        details
          ? `Votre demande ${details.reference} a bien été enregistrée.`
          : 'Votre espace client LegalGo a été créé.',
        'Pour votre sécurité, LegalGo privilégie un lien sécurisé de création ou de réinitialisation du mot de passe.',
      ],
      details: details
        ? [
            { label: 'Référence dossier', value: details.reference },
            { label: 'Service choisi', value: details.serviceTitle },
            { label: 'Pack choisi', value: details.packTitle },
            { label: 'Email de connexion', value: to },
          ]
        : [{ label: 'Email de connexion', value: to }],
      cta: loginUrl ? { label: 'Me connecter', url: loginUrl } : undefined,
      notice: 'Si vous ne connaissez pas encore votre mot de passe, utilisez le lien de création ou de réinitialisation reçu par email.',
    });

    return this.send({
      to,
      subject: 'Votre accès LegalGo sécurisé',
      ...email,
    });
  }

  async sendPasswordReset(to: string, details: { resetUrl: string; expiresAt: Date }) {
    const email = this.renderTransactionalEmail({
      preheader: 'Créez ou réinitialisez votre mot de passe LegalGo.',
      eyebrow: 'Sécurité',
      title: 'Créer ou réinitialiser votre mot de passe',
      intro: [
        'Bonjour,',
        'Vous pouvez créer ou réinitialiser votre mot de passe LegalGo avec le lien sécurisé ci-dessous.',
      ],
      details: [
        { label: 'Email concerné', value: to },
        { label: 'Expiration du lien', value: details.expiresAt },
      ],
      cta: { label: 'Créer mon mot de passe', url: details.resetUrl },
      notice: 'Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer cet email.',
    });

    return this.send({
      to,
      subject: 'Création ou réinitialisation de votre mot de passe LegalGo',
      ...email,
    });
  }

  async sendStepperAccountCreated(to: string, details: StepperAccountEmailDetails) {
    return this.sendRequestCreated(to, details);
  }

  async sendRequestCreated(to: string, details: StepperAccountEmailDetails) {
    const email = this.renderTransactionalEmail({
      preheader: `Votre dossier ${details.reference} est pris en compte par LegalGo.`,
      eyebrow: 'Dossier créé',
      title: 'Votre dossier est pris en compte',
      intro: [
        'Bonjour,',
        details.isNewClient
          ? 'Bienvenue chez LegalGo. Votre espace client a été créé automatiquement.'
          : 'Votre espace client LegalGo a été retrouvé et associé à votre nouvelle demande.',
        'Votre dossier a bien été pris en compte. L’équipe LegalGo peut vous contacter si nécessaire.',
      ],
      details: [
        { label: 'Référence dossier', value: details.reference },
        { label: 'Service choisi', value: details.serviceTitle },
        { label: 'Pack choisi', value: details.packTitle },
        { label: 'Expiration du lien', value: details.expiresAt },
      ],
      cta: { label: 'Définir mon mot de passe', url: details.resetUrl },
      closing: 'Merci pour votre confiance. Nous revenons vers vous dès que nécessaire.',
    });

    return this.send({
      to,
      subject: `Votre dossier LegalGo ${details.reference} est pris en compte`,
      ...email,
    });
  }

  async sendPaymentConfirmation(to: string, details: RequestEmailDetails) {
    return this.sendPaymentConfirmed(to, details);
  }

  async sendPaymentConfirmed(to: string, details: RequestEmailDetails) {
    const email = this.renderTransactionalEmail({
      preheader: `Votre paiement pour le dossier ${details.reference} est confirmé.`,
      eyebrow: 'Paiement confirmé',
      title: 'Paiement confirmé',
      intro: [
        'Bonjour,',
        `Votre paiement pour le dossier ${details.reference} a bien été confirmé.`,
        'Votre demande est maintenant transmise à notre équipe.',
      ],
      details: [
        { label: 'Référence dossier', value: details.reference },
        { label: 'Service choisi', value: details.serviceTitle },
        { label: 'Pack choisi', value: details.packTitle },
      ],
      cta: { label: 'Accéder à mon espace', url: details.loginUrl },
      notice: 'Notre équipe vous contactera sous 24-48h pour finaliser votre dossier.',
    });

    return this.send({
      to,
      subject: `Paiement confirmé - dossier ${details.reference}`,
      ...email,
    });
  }

  async sendRequestNotification(to: string, reference: string, message: string) {
    const email = this.renderTransactionalEmail({
      preheader: `Mise à jour du dossier ${reference}.`,
      eyebrow: 'Mise à jour dossier',
      title: `Mise à jour de votre dossier ${reference}`,
      intro: [message],
      details: [{ label: 'Référence dossier', value: reference }],
      cta: { label: 'Voir mon dossier', url: this.frontendUrl('/dashboard/requests') },
    });

    return this.send({
      to,
      subject: `Mise à jour dossier ${reference}`,
      ...email,
    });
  }

  async sendPendingPaymentAdminNotification(to: string, details: PendingPaymentAdminDetails) {
    const email = this.renderTransactionalEmail({
      preheader: `Nouvelle demande ${details.reference} en attente de paiement.`,
      eyebrow: 'Notification admin',
      title: 'Nouvelle demande en attente de paiement',
      intro: [
        'Une nouvelle demande LegalGo a été commencée et reste en attente de paiement.',
        'Cette demande est visible dans le dashboard admin afin que l’équipe puisse recontacter le prospect si nécessaire.',
      ],
      details: [
        { label: 'Référence dossier', value: details.reference },
        { label: 'Service', value: details.serviceTitle },
        { label: 'Pack', value: details.packTitle },
        { label: 'Email client', value: details.customerEmail },
        { label: 'Téléphone client', value: details.customerPhone ?? 'Non renseigné' },
        { label: 'Date de création', value: details.createdAt },
      ],
      cta: { label: 'Ouvrir le dashboard admin', url: this.frontendUrl('/admin/requests') },
    });

    return this.send({
      to,
      subject: `Nouvelle demande en attente de paiement - ${details.reference}`,
      ...email,
    });
  }

  async sendDocumentRequested(to: string, details: DocumentEmailDetails) {
    const email = this.renderTransactionalEmail({
      preheader: `Un document est demandé pour votre dossier ${details.reference}.`,
      eyebrow: 'Document demandé',
      title: 'Un document est demandé',
      intro: [
        'Bonjour,',
        `Un document est demandé pour votre dossier ${details.reference}.`,
        'Vous pouvez l’ajouter depuis votre espace client LegalGo.',
      ],
      details: [
        { label: 'Référence dossier', value: details.reference },
        { label: 'Document', value: details.title },
        { label: 'Message client', value: details.message ?? null },
      ],
      cta: { label: 'Ajouter le document', url: this.frontendUrl('/dashboard/documents') },
    });

    return this.send({
      to,
      subject: `Document demandé - dossier ${details.reference}`,
      ...email,
    });
  }

  async sendDocumentStatusChanged(to: string, details: DocumentEmailDetails) {
    const statusLabels: Record<DocumentStatus, string> = {
      [DocumentStatus.PENDING]: 'en attente',
      [DocumentStatus.SENT]: 'envoyé',
      [DocumentStatus.VALIDATED]: 'validé',
      [DocumentStatus.REJECTED]: 'rejeté',
      [DocumentStatus.OFFICIAL_AVAILABLE]: 'disponible',
    };
    const currentStatus = details.status ?? DocumentStatus.SENT;
    const email = this.renderTransactionalEmail({
      preheader: `Mise à jour du document ${details.title}.`,
      eyebrow: 'Document',
      title: 'Mise à jour de document',
      intro: [
        'Bonjour,',
        `Le document "${details.title}" du dossier ${details.reference} est maintenant ${statusLabels[currentStatus]}.`,
        currentStatus === DocumentStatus.OFFICIAL_AVAILABLE
          ? 'Un document officiel est disponible dans votre espace client.'
          : '',
      ],
      details: [
        { label: 'Référence dossier', value: details.reference },
        { label: 'Document', value: details.title },
        { label: 'Statut', value: statusLabels[currentStatus] },
        { label: 'Motif', value: details.rejectionReason ?? null },
      ],
      cta: { label: 'Voir mes documents', url: this.frontendUrl('/dashboard/documents') },
    });

    return this.send({
      to,
      subject: `Mise à jour document - dossier ${details.reference}`,
      ...email,
    });
  }

  async sendAdminDocumentUploaded(to: string, details: AdminDocumentUploadedDetails) {
    const email = this.renderTransactionalEmail({
      preheader: `Un client a ajouté un document pour ${details.reference}.`,
      eyebrow: 'Notification admin',
      title: 'Document client uploadé',
      intro: ['Un client a ajouté un document dans son espace LegalGo.'],
      details: [
        { label: 'Référence dossier', value: details.reference },
        { label: 'Document', value: details.title },
        { label: 'Client', value: details.customerEmail || 'Non renseigné' },
      ],
      cta: { label: 'Voir la demande', url: this.frontendUrl('/admin/requests') },
    });

    return this.send({
      to,
      subject: `Document client uploadé - dossier ${details.reference}`,
      ...email,
    });
  }

  async sendSubscriptionCreated(to: string, details: { formula: string; renewalDate: string }) {
    const email = this.renderTransactionalEmail({
      preheader: 'Votre abonnement de domiciliation LegalGo est actif.',
      eyebrow: 'Domiciliation',
      title: 'Votre abonnement est actif',
      intro: ['Bonjour,', `Votre abonnement de domiciliation "${details.formula}" est actif.`],
      details: [
        { label: 'Formule', value: details.formula },
        { label: 'Prochaine échéance', value: details.renewalDate },
      ],
      cta: { label: 'Voir mes abonnements', url: this.frontendUrl('/dashboard/subscriptions') },
    });

    return this.send({
      to,
      subject: 'Votre abonnement de domiciliation LegalGo est actif',
      ...email,
    });
  }

  async sendSubscriptionReminder(to: string, details: { formula: string; renewalDate: string }) {
    const email = this.renderTransactionalEmail({
      preheader: 'Votre abonnement de domiciliation est en retard ou expiré.',
      eyebrow: 'Rappel abonnement',
      title: 'Rappel abonnement de domiciliation',
      intro: [
        'Bonjour,',
        `Votre abonnement "${details.formula}" est en retard ou expiré.`,
        'Merci de le renouveler depuis votre espace client.',
      ],
      details: [
        { label: 'Formule', value: details.formula },
        { label: 'Échéance', value: details.renewalDate },
      ],
      cta: { label: 'Renouveler mon abonnement', url: this.frontendUrl('/dashboard/subscriptions') },
      notice: 'Si vous avez déjà régularisé votre abonnement, vous pouvez ignorer ce message.',
    });

    return this.send({
      to,
      subject: 'Rappel abonnement de domiciliation LegalGo',
      ...email,
    });
  }

  async sendTestEmail(to: string) {
    const email = this.renderTransactionalEmail({
      preheader: 'Configuration email LegalGo opérationnelle.',
      eyebrow: 'Test email',
      title: 'Configuration email opérationnelle',
      intro: [
        'Cet email confirme que la configuration email LegalGo fonctionne.',
        'Le template transactionnel HTML table-based est bien rendu.',
      ],
      details: [
        { label: 'Destinataire', value: to },
        { label: 'Provider', value: this.provider },
        { label: 'Date du test', value: new Date() },
      ],
      cta: { label: 'Ouvrir LegalGo', url: this.frontendUrl('/') },
    });

    return this.send({
      to,
      subject: 'Email de test LegalGo',
      ...email,
    });
  }

  private async send(message: EmailPayload) {
    const html =
      message.html ??
      this.renderTransactionalEmail({
        preheader: message.subject,
        title: message.subject,
        intro: [message.text ?? ''],
      }).html;
    const text = message.text ?? this.htmlToText(html);
    const disabled = this.config.get<boolean>('mail.disabled');
    this.logger.log(`Email provider=${this.provider} | Destinataire: ${message.to} | Sujet: ${message.subject}`);

    if (disabled) {
      this.logger.log(
        `Email non envoyé (envoi désactivé) | Provider: ${this.provider} | Destinataire: ${message.to} | Sujet: ${message.subject}`,
      );
      return { sent: false, skipped: true };
    }

    if (this.provider === 'smtp') {
      return this.sendWithSmtp(message, html, text);
    }

    return this.sendWithMailtrap(message, html, text);
  }

  private async sendWithSmtp(message: EmailPayload, html: string, text: string) {
    if (!this.transporter) {
      this.logger.warn(
        `Email non envoyé (SMTP non configuré) | Destinataire: ${message.to} | Sujet: ${message.subject}`,
      );
      return { sent: false, skipped: true };
    }

    try {
      const response = await this.transporter.sendMail({
        from: this.config.get<string>('mail.from') ?? 'LegalGo <hello@demomailtrap.co>',
        to: message.to,
        subject: message.subject,
        text,
        html,
      });
      this.logger.log(
        `Email envoyé avec succès | Provider: smtp | Destinataire: ${message.to} | Sujet: ${message.subject}`,
      );
      return { sent: true, messageId: response.messageId };
    } catch (error) {
      this.logger.error(
        `Erreur SMTP | Destinataire: ${message.to} | Sujet: ${message.subject}`,
        error instanceof Error ? error.stack : JSON.stringify(error),
      );
      return { sent: false };
    }
  }

  private async sendWithMailtrap(message: EmailPayload, html: string, text: string) {
    if (!this.client) {
      this.logger.warn(
        `Email non envoyé (Mailtrap désactivé ou token absent) | Destinataire: ${message.to} | Sujet: ${message.subject}`,
      );
      return { sent: false, skipped: true };
    }

    try {
      const response = await this.client.send({
        from: {
          email: this.config.get<string>('mail.fromEmail') ?? 'hello@demomailtrap.co',
          name: this.config.get<string>('mail.fromName') ?? 'LegalGo',
        },
        to: [{ email: message.to }],
        subject: message.subject,
        text,
        html,
      });
      this.logger.log(
        `Email envoyé avec succès | Provider: mailtrap | Destinataire: ${message.to} | Sujet: ${message.subject}`,
      );
      return { sent: true, messageIds: response.message_ids };
    } catch (error) {
      this.logger.error(
        `Erreur Mailtrap | Destinataire: ${message.to} | Sujet: ${message.subject}`,
        error instanceof Error ? error.stack : JSON.stringify(error),
      );
      return { sent: false };
    }
  }

  private renderTransactionalEmail(options: TransactionalEmailOptions): RenderedEmail {
    const html = this.renderHtmlEmail(options);
    return {
      html,
      text: this.renderTextEmail(options),
    };
  }

  private renderHtmlEmail(options: TransactionalEmailOptions) {
    const frontendUrl = this.frontendUrl('/');
    const logoUrl = this.frontendUrl('/legalgo-logo.png');
    const safePreheader = this.escapeHtml(options.preheader);
    const intro = this.renderIntro(options.intro ?? []);
    const details = this.renderDetails(options.details ?? []);
    const cta = options.cta ? this.renderCta(options.cta) : '';
    const notice = options.notice ? this.renderNotice(options.notice) : '';
    const closing = options.closing ? this.renderParagraph(options.closing) : '';
    const currentYear = new Date().getFullYear();

    return `<!doctype html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
  <head>
    <meta charset="utf-8">
    <meta http-equiv="x-ua-compatible" content="ie=edge">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="format-detection" content="telephone=no,address=no,email=no,date=no,url=no">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${this.escapeHtml(options.title)}</title>
    <!--[if gte mso 9]>
    <xml>
      <o:OfficeDocumentSettings>
        <o:AllowPNG/>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
    <![endif]-->
    <style>
      @media screen and (max-width: 620px) {
        .lg-container { width: 100% !important; }
        .lg-shell { padding: 18px 12px !important; }
        .lg-card { border-radius: 0 !important; }
        .lg-content { padding: 28px 20px !important; }
        .lg-title { font-size: 24px !important; line-height: 30px !important; }
        .lg-detail-label, .lg-detail-value { display: block !important; width: 100% !important; padding-right: 0 !important; }
        .lg-detail-value { padding-top: 4px !important; }
        .lg-button { width: 100% !important; }
        .lg-button a { display: block !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#F6F8FB;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">
      ${safePreheader}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F6F8FB" style="width:100%;margin:0;padding:0;background-color:#F6F8FB;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;">
      <tr>
        <td align="center" class="lg-shell" style="padding:32px 16px;">
          <!--[if mso]>
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td>
          <![endif]-->
          <table role="presentation" class="lg-container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;">
            <tr>
              <td align="left" style="padding:0 0 18px;">
                <a href="${this.escapeAttribute(frontendUrl)}" target="_blank" style="text-decoration:none;">
                  <img src="${this.escapeAttribute(logoUrl)}" width="148" alt="LegalGo" border="0" style="display:block;width:148px;max-width:148px;height:auto;border:0;outline:none;text-decoration:none;font-family:Arial,sans-serif;font-size:24px;font-weight:bold;color:#4552C6;">
                </a>
              </td>
            </tr>
            <tr>
              <td class="lg-card" bgcolor="#FFFFFF" style="background-color:#FFFFFF;border:1px solid #E0E4EB;border-radius:8px;box-shadow:0 12px 32px rgba(15,23,42,0.08);overflow:hidden;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;">
                  <tr>
                    <td class="lg-content" style="padding:36px 40px 34px;font-family:Arial,Helvetica,sans-serif;color:#38464A;">
                      ${options.eyebrow ? `<div style="margin:0 0 12px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;font-weight:bold;letter-spacing:0.08em;text-transform:uppercase;color:#4552C6;">${this.escapeHtml(options.eyebrow)}</div>` : ''}
                      <h1 class="lg-title" style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:28px;line-height:36px;font-weight:700;color:#18272D;letter-spacing:0;">
                        ${this.escapeHtml(options.title)}
                      </h1>
                      ${intro}
                      ${details}
                      ${cta}
                      ${notice}
                      ${closing}
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:20px 18px 0;font-family:Arial,Helvetica,sans-serif;color:#7A889A;">
                <p style="margin:0 0 8px;font-size:12px;line-height:18px;color:#7A889A;">
                  LegalGo - email transactionnel automatique.
                </p>
                <p style="margin:0 0 8px;font-size:12px;line-height:18px;color:#7A889A;">
                  Vous recevez cet email dans le cadre de votre relation avec LegalGo ou du suivi d’un dossier juridique.
                </p>
                <p style="margin:0;font-size:12px;line-height:18px;color:#9AA6B6;">
                  © ${currentYear} LegalGo. Tous droits réservés.
                </p>
              </td>
            </tr>
          </table>
          <!--[if mso]>
          </td></tr></table>
          <![endif]-->
        </td>
      </tr>
    </table>
  </body>
</html>`;
  }

  private renderIntro(lines: string[]) {
    return lines.filter(Boolean).map((line) => this.renderParagraph(line)).join('');
  }

  private renderParagraph(line: string) {
    return `<p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:24px;color:#4C5B66;">${this.escapeHtml(line)}</p>`;
  }

  private renderDetails(details: EmailDetail[]) {
    const rows = details
      .filter((detail) => detail.value !== undefined && detail.value !== null && String(detail.value).trim() !== '')
      .map((detail) => {
        const value = detail.value instanceof Date ? this.formatDateTime(detail.value) : String(detail.value);
        return `<tr>
          <td class="lg-detail-label" width="38%" valign="top" style="padding:10px 12px 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;font-weight:bold;color:#64748B;border-bottom:1px solid #EEF2F7;">
            ${this.escapeHtml(detail.label)}
          </td>
          <td class="lg-detail-value" width="62%" valign="top" style="padding:10px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;color:#18272D;border-bottom:1px solid #EEF2F7;">
            ${this.escapeHtml(value)}
          </td>
        </tr>`;
      })
      .join('');

    if (!rows) return '';

    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;margin:22px 0 24px;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;">
      <tr>
        <td style="padding:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:16px;font-weight:bold;letter-spacing:0.06em;text-transform:uppercase;color:#38464A;">
          Détails
        </td>
      </tr>
      <tr>
        <td>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FBFCFE" style="width:100%;background-color:#FBFCFE;border:1px solid #E0E4EB;border-radius:8px;border-collapse:separate;mso-table-lspace:0pt;mso-table-rspace:0pt;">
            <tr>
              <td style="padding:4px 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;">
                  ${rows}
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;
  }

  private renderCta(action: EmailAction) {
    const safeUrl = this.escapeAttribute(action.url);
    const safeLabel = this.escapeHtml(action.label);
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="lg-button" style="margin:24px 0 24px;border-collapse:collapse;mso-table-lspace:0pt;mso-table-rspace:0pt;">
      <tr>
        <td align="center" bgcolor="#4552C6" style="border-radius:8px;background-color:#4552C6;mso-padding-alt:14px 24px;">
          <!--[if mso]>
          <v:roundrect href="${safeUrl}" style="height:46px;v-text-anchor:middle;width:260px;" arcsize="14%" stroke="f" fillcolor="#4552C6">
            <w:anchorlock/>
            <center style="color:#FFFFFF;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;">${safeLabel}</center>
          </v:roundrect>
          <![endif]-->
          <!--[if !mso]><!-->
          <a href="${safeUrl}" target="_blank" style="display:inline-block;padding:14px 24px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:18px;font-weight:bold;color:#FFFFFF;text-decoration:none;background-color:#4552C6;border-radius:8px;">
            ${safeLabel}
          </a>
          <!--<![endif]-->
        </td>
      </tr>
    </table>`;
  }

  private renderNotice(message: string) {
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F4F6FF" style="width:100%;margin:22px 0 8px;background-color:#F4F6FF;border:1px solid #DDE2FF;border-radius:8px;border-collapse:separate;mso-table-lspace:0pt;mso-table-rspace:0pt;">
      <tr>
        <td style="padding:14px 16px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:22px;color:#38464A;">
          ${this.escapeHtml(message)}
        </td>
      </tr>
    </table>`;
  }

  private renderTextEmail(options: TransactionalEmailOptions) {
    const lines = [
      'LegalGo',
      '',
      options.title,
      '',
      ...(options.intro ?? []).filter(Boolean),
    ];

    const details = (options.details ?? []).filter(
      (detail) => detail.value !== undefined && detail.value !== null && String(detail.value).trim() !== '',
    );
    if (details.length) {
      lines.push('', 'Détails');
      for (const detail of details) {
        const value = detail.value instanceof Date ? this.formatDateTime(detail.value) : String(detail.value);
        lines.push(`- ${detail.label} : ${value}`);
      }
    }

    if (options.cta) {
      lines.push('', `${options.cta.label} : ${options.cta.url}`);
    }

    if (options.notice) {
      lines.push('', options.notice);
    }

    if (options.closing) {
      lines.push('', options.closing);
    }

    lines.push(
      '',
      'LegalGo - email transactionnel automatique.',
      'Vous recevez cet email dans le cadre de votre relation avec LegalGo ou du suivi d’un dossier juridique.',
      `© ${new Date().getFullYear()} LegalGo. Tous droits réservés.`,
    );

    return lines.join('\n');
  }

  private frontendUrl(path: string) {
    const base = (this.config.get<string>('app.frontendUrl') ?? 'http://localhost:3000').replace(/\/+$/, '');
    const normalizedPath = path.startsWith('/') ? path : `/${path}`;
    return `${base}${normalizedPath}`;
  }

  private formatDateTime(value: Date) {
    return value.toLocaleString('fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  private htmlToText(html: string) {
    return html
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<\/(p|div|h1|h2|h3|tr|table)>/gi, '\n')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  private escapeHtml(value: string) {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private escapeAttribute(value: string) {
    return this.escapeHtml(value);
  }
}
