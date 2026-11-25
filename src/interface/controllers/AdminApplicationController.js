const ListApplications = require('../../application/use-cases/admin/ListApplications');
const GetApplicationDetail = require('../../application/use-cases/admin/GetApplicationDetail');
const UpdateApplication = require('../../application/use-cases/admin/UpdateApplication');
const ChangeApplicationStatus = require('../../application/use-cases/admin/ChangeApplicationStatus');
const ResendApplicationEmail = require('../../application/use-cases/admin/ResendApplicationEmail');
const GetDashboardMetrics = require('../../application/use-cases/admin/GetDashboardMetrics');
const ExportApplications = require('../../application/use-cases/admin/ExportApplications');
const PdfLibService = require('../../infrastructure/pdf/PdfLibService');
const ApplicationModel = require('../../infrastructure/database/models/ApplicationModel');
const { logAudit } = require('../../infrastructure/security/auditLogger');

class AdminApplicationController {
  constructor() {
    this.listApplications = new ListApplications();
    this.getApplicationDetail = new GetApplicationDetail();
    this.updateApplication = new UpdateApplication();
    this.changeApplicationStatus = new ChangeApplicationStatus();
    this.resendApplicationEmail = new ResendApplicationEmail();
    this.getDashboardMetrics = new GetDashboardMetrics();
    this.exportApplications = new ExportApplications();
    this.pdfService = new PdfLibService();
  }

  async list(req, res) {
    try {
      const result = await this.listApplications.execute(req.query);
      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  async detail(req, res) {
    try {
      const result = await this.getApplicationDetail.execute(req.params.id);
      return res.status(200).json(result);
    } catch (error) {
      return res.status(404).json({ error: error.message });
    }
  }

  async update(req, res) {
    try {
      const result = await this.updateApplication.execute(req.params.id, req.body, req);
      return res.status(200).json({ message: 'Candidatura atualizada com sucesso.', data: result });
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }

  async changeStatus(req, res) {
    try {
      const result = await this.changeApplicationStatus.execute(req.params.id, req.body, req);
      return res.status(200).json({ message: 'Status alterado com sucesso.', data: result });
    } catch (error) {
      return res.status(400).json({ error: error.message });
    }
  }

  async delete(req, res) {
    try {
      const { id } = req.params;
      const app = await ApplicationModel.findByPk(id);
      if (!app) return res.status(404).json({ error: 'Candidatura não encontrada.' });

      // Soft delete com paranoid: true
      await app.destroy();

      await logAudit({
        req,
        acao: 'SOFT_DELETE_APPLICATION',
        entidade: 'Application',
        entidadeId: id,
        detalhes: { fullName: app.fullName },
      });

      return res.status(200).json({ message: 'Candidatura excluída com sucesso (soft delete).' });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  async anonymize(req, res) {
    try {
      const { id } = req.params;
      const app = await ApplicationModel.findByPk(id);
      if (!app) return res.status(404).json({ error: 'Candidatura não encontrada.' });

      // LGPD: Anonimização e exclusão definitiva
      app.fullName = 'ANONIMIZADO (LGPD)';
      app.cpf = null;
      app.rg = null;
      app.pis = null;
      app.email = 'anonimizado@lgpd.local';
      app.phone = '00000000000';
      app.endereco = 'ANONIMIZADO';
      await app.save();

      // Exclusão forçada no banco
      await app.destroy({ force: true });

      await logAudit({
        req,
        acao: 'LGPD_ANONYMIZE_APPLICATION',
        entidade: 'Application',
        entidadeId: id,
      });

      return res.status(200).json({ message: 'Dados anonimizados e excluídos definitivamente (LGPD).' });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  async downloadPdf(req, res) {
    try {
      const { id } = req.params;
      const app = await ApplicationModel.findByPk(id);
      if (!app) return res.status(404).json({ error: 'Candidatura não encontrada.' });

      // Geração SOB DEMANDA diretamente em memória para compatibilidade serverless / Vercel
      const pdfBuffer = await this.pdfService.generateBuffer(app);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `inline; filename="Ficha_${app.fullName.replace(/\s+/g, '_')}.pdf"`
      );
      return res.send(pdfBuffer);
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao gerar PDF sob demanda: ' + error.message });
    }
  }

  async resendEmail(req, res) {
    try {
      const result = await this.resendApplicationEmail.execute(req.params.id, req.body, req);
      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao reenviar e-mail: ' + error.message });
    }
  }

  async bulkActions(req, res) {
    try {
      const { ids, action, status } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: 'Nenhum ID fornecido.' });
      }

      if (action === 'change_status') {
        if (!status) return res.status(400).json({ error: 'Novo status não informado.' });
        await ApplicationModel.update({ status }, { where: { id: ids } });

        await logAudit({
          req,
          acao: 'BULK_CHANGE_STATUS',
          entidade: 'Application',
          detalhes: { total: ids.length, novoStatus: status, ids },
        });

        return res.status(200).json({ message: `Status alterado para ${ids.length} candidaturas.` });
      }

      if (action === 'delete') {
        await ApplicationModel.destroy({ where: { id: ids } });
        await logAudit({
          req,
          acao: 'BULK_DELETE',
          entidade: 'Application',
          detalhes: { total: ids.length, ids },
        });
        return res.status(200).json({ message: `${ids.length} candidaturas excluídas.` });
      }

      return res.status(400).json({ error: 'Ação em lote inválida.' });
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  async dashboard(req, res) {
    try {
      const metrics = await this.getDashboardMetrics.execute(req.query);
      return res.status(200).json(metrics);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  async export(req, res) {
    try {
      const format = req.query.format || 'xlsx';
      const fileData = await this.exportApplications.execute({
        format,
        filters: req.query,
        req,
      });

      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename="candidaturas.csv"');
        return res.send(fileData);
      }

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="candidaturas.xlsx"');
      return res.send(fileData);
    } catch (error) {
      return res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new AdminApplicationController();
