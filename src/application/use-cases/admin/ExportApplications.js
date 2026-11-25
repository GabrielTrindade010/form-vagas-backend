const { Op } = require('sequelize');
const ExcelJS = require('exceljs');
const ApplicationModel = require('../../../infrastructure/database/models/ApplicationModel');
const ExperienceModel = require('../../../infrastructure/database/models/ExperienceModel');
const { logAudit } = require('../../../infrastructure/security/auditLogger');

class ExportApplications {
  async execute({ format = 'xlsx', ids, filters = {}, req }) {
    const where = {};

    if (Array.isArray(ids) && ids.length > 0) {
      where.id = { [Op.in]: ids };
    } else {
      if (filters.search) {
        const s = `%${filters.search.trim()}%`;
        where[Op.or] = [
          { fullName: { [Op.like]: s } },
          { cpf: { [Op.like]: s } },
          { nomeVaga: { [Op.like]: s } },
        ];
      }
      if (filters.status) where.status = filters.status;
      if (filters.entrevistador) where.entrevistador = filters.entrevistador;
      if (filters.nomeVaga) where.nomeVaga = filters.nomeVaga;
    }

    const applications = await ApplicationModel.findAll({
      where,
      include: [{ model: ExperienceModel, as: 'experiences' }],
      order: [['createdAt', 'DESC']],
    });

    await logAudit({
      req,
      acao: 'EXPORT_APPLICATIONS',
      entidade: 'Application',
      detalhes: { format, totalRegistros: applications.length, filters },
    });

    if (format === 'csv') {
      return this.generateCsv(applications);
    }

    return this.generateXlsx(applications);
  }

  generateCsv(applications) {
    const headers = [
      'ID', 'Nome Completo', 'Vaga', 'Entrevistador', 'Status', 'Celular', 'Email',
      'Cidade', 'Data Nascimento', 'CPF', 'RG', 'PCD', 'Turnos', 'Temporario', 'Data Criacao'
    ];

    const escapeCsv = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const rows = applications.map(app => [
      app.id,
      app.fullName,
      app.nomeVaga,
      app.entrevistador,
      app.status,
      app.phone,
      app.email,
      app.cidade,
      app.dataNascimento,
      app.cpf,
      app.rg,
      app.portadorDeficiencia ? 'Sim' : 'Não',
      app.trabalhoTurnos ? 'Sim' : 'Não',
      app.trabalhoTemporario ? 'Sim' : 'Não',
      app.createdAt ? new Date(app.createdAt).toISOString() : '',
    ].map(escapeCsv).join(';'));

    return '\uFEFF' + [headers.map(escapeCsv).join(';'), ...rows].join('\r\n');
  }

  async generateXlsx(applications) {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Formel D - Form Vagas';
    workbook.created = new Date();

    const sheetApps = workbook.addWorksheet('Candidaturas');
    sheetApps.columns = [
      { header: 'ID', key: 'id', width: 36 },
      { header: 'Nome Completo', key: 'fullName', width: 28 },
      { header: 'Vaga Pretendida', key: 'nomeVaga', width: 22 },
      { header: 'Entrevistador', key: 'entrevistador', width: 22 },
      { header: 'Status', key: 'status', width: 18 },
      { header: 'Celular', key: 'phone', width: 16 },
      { header: 'E-mail', key: 'email', width: 26 },
      { header: 'Cidade', key: 'cidade', width: 18 },
      { header: 'Nascimento', key: 'dataNascimento', width: 14 },
      { header: 'CPF', key: 'cpf', width: 16 },
      { header: 'RG', key: 'rg', width: 14 },
      { header: 'PCD', key: 'pcd', width: 8 },
      { header: 'Disponível Turnos', key: 'turnos', width: 16 },
      { header: 'Trabalho Temporário', key: 'temp', width: 18 },
      { header: 'Escolaridade', key: 'escolaridade', width: 20 },
      { header: 'Criado Em', key: 'createdAt', width: 20 },
    ];

    sheetApps.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheetApps.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF004D4D' },
    };

    const sheetExp = workbook.addWorksheet('Experiências');
    sheetExp.columns = [
      { header: 'ID Candidatura', key: 'applicationId', width: 36 },
      { header: 'Nome Candidato', key: 'candidatoNome', width: 26 },
      { header: 'Empresa', key: 'company', width: 26 },
      { header: 'Cargo / Função', key: 'position', width: 22 },
      { header: 'Data Início', key: 'startDate', width: 14 },
      { header: 'Data Término', key: 'endDate', width: 14 },
      { header: 'Descrição', key: 'description', width: 32 },
    ];
    sheetExp.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    sheetExp.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF004D4D' },
    };

    applications.forEach(app => {
      sheetApps.addRow({
        id: app.id,
        fullName: app.fullName,
        nomeVaga: app.nomeVaga,
        entrevistador: app.entrevistador,
        status: app.status,
        phone: app.phone,
        email: app.email,
        cidade: app.cidade,
        dataNascimento: app.dataNascimento,
        cpf: app.cpf,
        rg: app.rg,
        pcd: app.portadorDeficiencia ? 'Sim' : 'Não',
        turnos: app.trabalhoTurnos ? 'Sim' : 'Não',
        temp: app.trabalhoTemporario ? 'Sim' : 'Não',
        escolaridade: app.escolaridade,
        createdAt: app.createdAt ? new Date(app.createdAt).toLocaleString('pt-BR') : '',
      });

      if (Array.isArray(app.experiences)) {
        app.experiences.forEach(exp => {
          sheetExp.addRow({
            applicationId: app.id,
            candidatoNome: app.fullName,
            company: exp.company,
            position: exp.position,
            startDate: exp.startDate,
            endDate: exp.endDate || 'Atual',
            description: exp.description,
          });
        });
      }
    });

    return await workbook.xlsx.writeBuffer();
  }
}

module.exports = ExportApplications;
