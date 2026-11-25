const AuditLogModel = require('../database/models/AuditLogModel');

async function logAudit({ req, adminId, adminNome, acao, entidade, entidadeId, detalhes }) {
  try {
    const ip = req ? (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || req.ip) : null;
    const userAgent = req ? req.headers['user-agent'] : null;

    await AuditLogModel.create({
      adminId: adminId || (req?.user ? req.user.id : null),
      adminNome: adminNome || (req?.user ? req.user.nome : null),
      acao,
      entidade,
      entidadeId: entidadeId ? String(entidadeId) : null,
      detalhes: detalhes || null,
      ip: ip ? String(ip) : null,
      userAgent: userAgent ? String(userAgent) : null,
    });
  } catch (error) {
    console.error('Falha ao registrar log de auditoria:', error.message);
  }
}

module.exports = { logAudit };
