const { Op, fn, col } = require('sequelize');
const ApplicationModel = require('../../../infrastructure/database/models/ApplicationModel');

class GetDashboardMetrics {
  async execute({ startDate, endDate } = {}) {
    const where = {};
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt[Op.gte] = new Date(startDate);
      if (endDate) {
        const eDate = new Date(endDate);
        eDate.setHours(23, 59, 59, 999);
        where.createdAt[Op.lte] = eDate;
      }
    }

    const now = new Date();
    const seteDiasAtras = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const trintaDiasAtras = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const total = await ApplicationModel.count({ where });
    const ultimos7Dias = await ApplicationModel.count({
      where: { ...where, createdAt: { [Op.gte]: seteDiasAtras } },
    });
    const ultimos30Dias = await ApplicationModel.count({
      where: { ...where, createdAt: { [Op.gte]: trintaDiasAtras } },
    });

    const statusCounts = await ApplicationModel.findAll({
      where,
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      group: ['status'],
      raw: true,
    });

    const porVaga = await ApplicationModel.findAll({
      where,
      attributes: ['nomeVaga', [fn('COUNT', col('id')), 'count']],
      group: ['nomeVaga'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      limit: 10,
      raw: true,
    });

    const porEntrevistador = await ApplicationModel.findAll({
      where,
      attributes: ['entrevistador', [fn('COUNT', col('id')), 'count']],
      group: ['entrevistador'],
      order: [[fn('COUNT', col('id')), 'DESC']],
      raw: true,
    });

    const porEscolaridade = await ApplicationModel.findAll({
      where,
      attributes: ['escolaridade', [fn('COUNT', col('id')), 'count']],
      group: ['escolaridade'],
      raw: true,
    });

    const pcdCount = await ApplicationModel.count({
      where: { ...where, portadorDeficiencia: true },
    });
    const turnosCount = await ApplicationModel.count({
      where: { ...where, trabalhoTurnos: true },
    });
    const temporarioCount = await ApplicationModel.count({
      where: { ...where, trabalhoTemporario: true },
    });

    const catorzeDiasAtras = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const timeline = await ApplicationModel.findAll({
      where: {
        ...where,
        createdAt: { [Op.gte]: catorzeDiasAtras },
      },
      attributes: [
        [fn('DATE', col('createdAt')), 'data'],
        [fn('COUNT', col('id')), 'count'],
      ],
      group: [fn('DATE', col('createdAt'))],
      order: [[fn('DATE', col('createdAt')), 'ASC']],
      raw: true,
    });

    return {
      cards: {
        total,
        ultimos7Dias,
        ultimos30Dias,
        pcdCount,
        turnosCount,
        temporarioCount,
      },
      porStatus: statusCounts,
      porVaga,
      porEntrevistador,
      porEscolaridade,
      timeline,
    };
  }
}

module.exports = GetDashboardMetrics;
