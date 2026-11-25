const nodemailer = require('nodemailer');
const path = require('path');
const fs = require('fs');

class EmailService {
  constructor() {
    const port = parseInt(process.env.SMTP_PORT, 10) || 587;
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      // port 465 = SSL (secure:true), port 587 = STARTTLS (secure:false)
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      // Force IPv4 — Render free tier blocks outbound IPv6
      family: 4,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
    });
  }

  async sendApplicationEmail(application, pdfFileNameOrBuffer, customRecipient = null) {
    let attachmentOption = null;

    if (Buffer.isBuffer(pdfFileNameOrBuffer)) {
      attachmentOption = {
        filename: `Solicitação_de_Trabalho_${application.fullName.replace(/\s+/g, '_')}.pdf`,
        content: pdfFileNameOrBuffer,
      };
    } else {
      const uploadsDir = process.env.VERCEL 
        ? '/tmp' 
        : path.join(__dirname, '../../../uploads');
      const pdfPath = path.join(uploadsDir, pdfFileNameOrBuffer);
      if (fs.existsSync(pdfPath)) {
        attachmentOption = {
          filename: `Solicitação_de_Trabalho_${application.fullName.replace(/\s+/g, '_')}.pdf`,
          path: pdfPath,
        };
      }
    }

    const emailMap = {
      'Diego Cavalcante': 'diego.cavalcante@formeld.com',
      'Jailta Silva': 'jailta.silva-extern@formeld.com',
      'Leonardo Rocha': 'leonardo.rocha@formeld.com',
      'Marcelo Capecci': 'marcelo.capecci@formeld.com',
      'Marcos Mondim': 'marcos.mondim@formeld.com',
      'Rafael Alves': 'rafael.alves@formeld.com',
      'Sidnei Trindade': 'sidnei.trindade@formeld.com',
      'Flávio Silva': 'flavio.silva@formeld.com',
      'Daniel Nascimento': 'daniel.nascimento@formeld.com',
      'Matheus Lamb': 'matheus.lamb@formeld.com',
      'Josenilda Dias': 'josenilda.dias@formeld.com',
    };

    const toEmail = customRecipient || emailMap[application.entrevistador] || 'sidnei.trindade@formeld.com';

    const mailOptions = {
      from: `"Solicitação de Trabalho " <${process.env.SMTP_USER}>`,
      to: toEmail,
      subject: `Solicitação de Trabalho: ${application.nomeVaga} - ${application.fullName}`,
      text: `Olá,

Segue formulário de solicitação de trabalho para pesquisa social.

Candidato: ${application.fullName}
Vaga: ${application.nomeVaga}
E-mail: ${application.email || 'Não informado'}
Telefone: ${application.phone}`,
      attachments: attachmentOption ? [attachmentOption] : [],
    };

    try {
      const info = await this.transporter.sendMail(mailOptions);
      console.log('Email enviado: %s', info.messageId);
      return info;
    } catch (error) {
      console.error('Erro ao enviar e-mail:', error);
      throw error;
    }
  }
}

module.exports = EmailService;
