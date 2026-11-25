const { Op } = require('sequelize');
const ApplicationModel = require('../../../infrastructure/database/models/ApplicationModel');

function maskDocument(val) {
  if (!val) return null;
  const clean = String(val).trim();
  if (clean.length <= 4) return '***';
  return clean.slice(0, 3) + '.***.***-' + clean.slice(-2);
}

class ListApplications {
  async execute({
    search,
    entrevistador,
    nomeVaga,
    status,
    portadorDeficiencia,
    trabalhoTurnos,
    trabalhoTemporario,
    estadoCivil,
    escolaridade,
    startDate,
    endDate,
    page = 1,
    limit = 10,
    sort = 'createdAt',
    order = 'DESC',
  }) {
    const where = {};

    if (search) {
      const s = `%${search.trim()}%`;
      where[Op.or] = [
        { fullName: { [Op.like]: s } },
        { cpf: { [Op.like]: s } },
        { nomeVaga: { [Op.like]: s } },
        { phone: { [Op.like]: s } },
        { email: { [Op.like]: s } },
      ];
    }

    if (entrevistador) where.entrevistador = entrevistador;
    if (nomeVaga) where.nomeVaga = nomeVaga;
    if (status) where.status = status;
    if (typeof portadorDeficiencia === 'boolean') where.portadorDeficiencia = portadorDeficiencia;
    if (typeof trabalhoTurnos === 'boolean') where.trabalhoTurnos = trabalhoTurnos;
    if (typeof trabalhoTemporario === 'boolean') where.trabalhoTemporario = trabalhoTemporario;
    if (estadoCivil) where.estadoCivil = estadoCivil;
    if (escolaridade) where.escolaridade = { [Op.like]: `%${escolaridade}%` };

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) {
        const eDate = new Date(endDate);
        eDate.setHours(23, 59, 59, 999);
        where.createdAt[Op.lte] = eDate;
      }
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const offset = (pageNum - 1) * limitNum;

    const allowedSortFields = [
      'fullName', 'nomeVaga', 'entrevistador', 'phone', 'cidade',
      'createdAt', 'status'
    ];
    const sortField = allowedSortFields.includes(sort) ? sort : 'createdAt';
    const sortOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const { count, rows } = await ApplicationModel.findAndCountAll({
      where,
      limit: limitNum,
      offset,
      order: [[sortField, sortOrder]],
      attributes: [
        'id', 'fullName', 'nomeVaga', 'entrevistador', 'phone', 'email',
        'cidade', 'estadoNasceu', 'status', 'cpf', 'rg', 'portadorDeficiencia',
        'createdAt', 'updatedAt'
      ],
    });

    const maskedRows = rows.map((app) => {
      const data = app.toJSON();
      data.cpfMascarado = maskDocument(data.cpf);
      delete data.cpf;
      delete data.rg;
      return data;
    });

    return {
      total: count,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(count / limitNum),
      data: maskedRows,
    };
  }
}

module.exports = ListApplications;
