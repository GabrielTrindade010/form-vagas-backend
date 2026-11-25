const ApplicationModel = require('../../../infrastructure/database/models/ApplicationModel');
const ApplicationStatusHistoryModel = require('../../../infrastructure/database/models/ApplicationStatusHistoryModel');
const { logAudit } = require('../../../infrastructure/security/auditLogger');

class ChangeApplicationStatus {
  async execute(id, { status, observacao }, req) {
    if (!id || !status) {
      throw new Error('ID e status são obrigatórios.');
    }

    const application = await ApplicationModel.findByPk(id);
    if (!application) {
      throw new Error('Candidatura não encontrada.');
    }

    const statusAnterior = application.status;
    application.status = status;
    await application.save();

    const adminId = req?.user?.id || null;
    const adminNome = req?.user?.nome || 'Sistema';

    await ApplicationStatusHistoryModel.create({
      applicationId: id,
      adminId,
      adminNome,
      statusDe: statusAnterior,
      statusPara: status,
      observacao: observacao || null,
    });

    await logAudit({
      req,
      acao: 'CHANGE_STATUS',
      entidade: 'Application',
      entidadeId: id,
      detalhes: { de: statusAnterior, para: status, observacao },
    });

    return application.toJSON();
  }
}

module.exports = ChangeApplicationStatus;
