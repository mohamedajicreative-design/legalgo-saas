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
    return this.send({ to, subject, html });
  }

  async sendAccountCreated(to: string) {
    return this.send({
      to,
      subject: 'Votre espace client LegalGo est prêt',
      html: this.paragraphs([
        'Bienvenue chez LegalGo.',
        'Votre compte client a été créé. Vous recevrez un lien sécurisé pour définir votre mot de passe.',
      ]),
    });
  }

  async sendTemporaryAccess(to: string, _temporaryPassword: string, details?: RequestEmailDetails) {
    const loginUrl = details?.loginUrl ?? this.config.get<string>('app.frontendUrl') ?? '';
    return this.send({
      to,
      subject: 'Votre accès LegalGo sécurisé',
      html: this.paragraphs([
        'Bienvenue chez LegalGo.',
        details
          ? `Votre demande ${details.reference} pour ${details.serviceTitle} avec le pack ${details.packTitle} a bien été enregistrée.`
          : 'Votre espace client LegalGo a été créé.',
        `Connexion : ${loginUrl}`,
        'Pour votre sécurité, LegalGo n’envoie pas de mot de passe en clair. Utilisez le lien de création ou de réinitialisation reçu par email.',
      ]),
    });
  }

  async sendPasswordReset(to: string, details: { resetUrl: string; expiresAt: Date }) {
    return this.send({
      to,
      subject: 'Création ou réinitialisation de votre mot de passe LegalGo',
      html: this.paragraphs([
        'Bonjour,',
        'Vous pouvez créer ou réinitialiser votre mot de passe LegalGo avec le lien sécurisé ci-dessous.',
        `<a href="${this.escapeAttribute(details.resetUrl)}">Créer ou réinitialiser mon mot de passe</a>`,
        `Expiration : ${details.expiresAt.toLocaleString('fr-FR')}`,
        'Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer cet email.',
      ]),
    });
  }

  async sendStepperAccountCreated(to: string, details: StepperAccountEmailDetails) {
    return this.sendRequestCreated(to, details);
  }

  async sendRequestCreated(to: string, details: StepperAccountEmailDetails) {
    return this.send({
      to,
      subject: `Votre dossier LegalGo ${details.reference} est pris en compte`,
      html: this.paragraphs([
        'Bonjour,',
        details.isNewClient
          ? 'Bienvenue chez LegalGo. Votre espace client a été créé automatiquement.'
          : 'Votre espace client LegalGo a été retrouvé et associé à votre nouvelle demande.',
        `Dossier : ${details.reference}`,
        `Service choisi : ${details.serviceTitle}`,
        `Pack choisi : ${details.packTitle}`,
        'Votre dossier a bien été pris en compte. L’équipe LegalGo peut vous contacter si nécessaire.',
        `<a href="${this.escapeAttribute(details.resetUrl)}">Définir mon mot de passe</a>`,
        `Expiration : ${details.expiresAt.toLocaleString('fr-FR')}`,
      ]),
    });
  }

  async sendPaymentConfirmation(to: string, details: RequestEmailDetails) {
    return this.sendPaymentConfirmed(to, details);
  }

  async sendPaymentConfirmed(to: string, details: RequestEmailDetails) {
    return this.send({
      to,
      subject: `Paiement confirmé - dossier ${details.reference}`,
      html: this.paragraphs([
        'Bonjour,',
        `Votre paiement pour le dossier ${details.reference} a bien été confirmé.`,
        `Service choisi : ${details.serviceTitle}`,
        `Pack choisi : ${details.packTitle}`,
        `Votre espace client est accessible ici : <a href="${this.escapeAttribute(details.loginUrl)}">LegalGo</a>`,
        'L’équipe LegalGo vous contactera sous 24-48h pour finaliser votre dossier.',
      ]),
    });
  }

  async sendRequestNotification(to: string, reference: string, message: string) {
    return this.send({
      to,
      subject: `Mise à jour dossier ${reference}`,
      html: this.paragraphs([message]),
    });
  }

  async sendPendingPaymentAdminNotification(to: string, details: PendingPaymentAdminDetails) {
    return this.send({
      to,
      subject: `Nouvelle demande en attente de paiement - ${details.reference}`,
      html: this.paragraphs([
        'Une nouvelle demande LegalGo a été commencée et reste en attente de paiement.',
        `Référence : ${details.reference}`,
        `Service : ${details.serviceTitle}`,
        `Pack : ${details.packTitle}`,
        `Email client : ${details.customerEmail}`,
        `Téléphone client : ${details.customerPhone ?? 'Non renseigné'}`,
        `Date de création : ${details.createdAt.toLocaleString('fr-FR')}`,
        'Cette demande est visible dans le dashboard admin afin que l’équipe puisse recontacter le prospect si nécessaire.',
      ]),
    });
  }

  async sendDocumentRequested(to: string, details: DocumentEmailDetails) {
    return this.send({
      to,
      subject: `Document demandé - dossier ${details.reference}`,
      html: this.paragraphs([
        'Bonjour,',
        `Un document est demandé pour votre dossier ${details.reference}.`,
        `Document : ${details.title}`,
        details.message ? `Message : ${details.message}` : '',
        'Vous pouvez l’ajouter depuis votre espace client LegalGo.',
      ]),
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
    return this.send({
      to,
      subject: `Mise à jour document - dossier ${details.reference}`,
      html: this.paragraphs([
        'Bonjour,',
        `Le document "${details.title}" du dossier ${details.reference} est maintenant ${statusLabels[details.status ?? DocumentStatus.SENT]}.`,
        details.rejectionReason ? `Motif : ${details.rejectionReason}` : '',
        details.status === DocumentStatus.OFFICIAL_AVAILABLE
          ? 'Un document officiel est disponible dans votre espace client.'
          : '',
      ]),
    });
  }

  async sendAdminDocumentUploaded(to: string, details: AdminDocumentUploadedDetails) {
    return this.send({
      to,
      subject: `Document client uploadé - dossier ${details.reference}`,
      html: this.paragraphs([
        'Un client a ajouté un document dans son espace LegalGo.',
        `Référence : ${details.reference}`,
        `Document : ${details.title}`,
        `Client : ${details.customerEmail || 'Non renseigné'}`,
      ]),
    });
  }

  async sendSubscriptionCreated(to: string, details: { formula: string; renewalDate: string }) {
    return this.send({
      to,
      subject: 'Votre abonnement de domiciliation LegalGo est actif',
      html: this.paragraphs([
        'Bonjour,',
        `Votre abonnement "${details.formula}" est actif.`,
        `Prochaine échéance : ${details.renewalDate}`,
      ]),
    });
  }

  async sendSubscriptionReminder(to: string, details: { formula: string; renewalDate: string }) {
    return this.send({
      to,
      subject: 'Rappel abonnement de domiciliation LegalGo',
      html: this.paragraphs([
        'Bonjour,',
        `Votre abonnement "${details.formula}" est en retard ou expiré.`,
        'Votre abonnement de domiciliation est en retard ou expiré.',
        'Merci de le renouveler depuis votre espace client.',
      ]),
    });
  }

  async sendTestEmail(to: string) {
    return this.send({
      to,
      subject: 'Email de test LegalGo',
      html: this.paragraphs(['Configuration email LegalGo opérationnelle.']),
    });
  }

  private async send(message: EmailPayload) {
    const html = message.html ?? this.paragraphs([message.text ?? '']);
    const disabled = this.config.get<boolean>('mail.disabled');
    this.logger.log(`Email provider=${this.provider} | Destinataire: ${message.to} | Sujet: ${message.subject}`);

    if (disabled) {
      this.logger.log(
        `Email non envoyé (envoi désactivé) | Provider: ${this.provider} | Destinataire: ${message.to} | Sujet: ${message.subject}`,
      );
      return { sent: false, skipped: true };
    }

    if (this.provider === 'smtp') {
      return this.sendWithSmtp(message, html);
    }

    return this.sendWithMailtrap(message, html);
  }

  private async sendWithSmtp(message: EmailPayload, html: string) {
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
        text: message.text,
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

  private async sendWithMailtrap(message: EmailPayload, html: string) {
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

  private paragraphs(lines: string[]) {
    const body = lines
      .filter(Boolean)
      .map((line) => (line.includes('<a ') ? line : this.escapeHtml(line)))
      .map((line) => `<p>${line}</p>`)
      .join('');

    return [
      '<div style="font-family:Arial,sans-serif;color:#38464A;line-height:1.55">',
      '<h2 style="color:#4552C6;margin:0 0 16px">LegalGo</h2>',
      body,
      '</div>',
    ].join('');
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
