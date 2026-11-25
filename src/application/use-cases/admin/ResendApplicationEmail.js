const ApplicationModel = require('../../../infrastructure/database/models/ApplicationModel');
const PdfLibService = require('../../../infrastructure/pdf/PdfLibService');
const EmailService = require('../../../infrastructure/email/EmailService');
const { logAudit } = require('../../../infrastructure/security/auditLogger');

class ResendApplicationEmail {
  constructor() {
    this.pdfService = new PdfLibService();
    this.emailService = new EmailService();
  }

  async execute(id, { customRecipient } = {}, req) {
    const application = await ApplicationModel.findByPk(id);
    if (!application) {
      throw new Error('Candidatura não encontrada.');
    }

    const pdfBuffer = await this.pdfService.generateBuffer(application);

    const result = await this.emailService.sendApplicationEmail(
      application,
      pdfBuffer,
      customRecipient || null
    );

    await logAudit({
      req,
      acao: 'RESEND_EMAIL',
      entidade: 'Application',
      entidadeId: id,
      detalhes: {
        destinatario: customRecipient || application.entrevistador,
        messageId: result?.messageId,
      },
    });

    return {
      message: 'E-mail reenviado com sucesso.',
      destinatario: customRecipient || application.entrevistador,
    };
  }
}

module.exports = ResendApplicationEmail;
