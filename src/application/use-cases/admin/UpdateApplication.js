const ApplicationModel = require('../../../infrastructure/database/models/ApplicationModel');
const ExperienceModel = require('../../../infrastructure/database/models/ExperienceModel');
const sequelize = require('../../../infrastructure/database');
const { logAudit } = require('../../../infrastructure/security/auditLogger');

class UpdateApplication {
  async execute(id, data, req) {
    if (!id) {
      throw new Error('ID da candidatura é obrigatório.');
    }

    const application = await ApplicationModel.findByPk(id);
    if (!application) {
      throw new Error('Candidatura não encontrada.');
    }

    const antes = application.toJSON();
    const t = await sequelize.transaction();

    try {
      const fieldsToUpdate = [
        'entrevistador', 'nomeVaga', 'fullName', 'phone', 'foneRes', 'foneRecado', 'falarCom',
        'dataNascimento', 'estadoNasceu', 'cidadeNasceu', 'estadoCivil', 'nomePai', 'nomeMae',
        'endereco', 'numero', 'complemento', 'rgDataEmissao', 'rgEstadoEmissor', 'cnhValidade',
        'cnhCategoria', 'cpf', 'raca', 'pis', 'trabalhouNaEmpresa', 'parentesNaEmpresa',
        'portadorDeficiencia', 'trabalhoTurnos', 'trabalhoTemporario', 'tamanhoCalca',
        'tamanhoCamiseta', 'tamanhoSapato', 'escolaridade', 'outrosCursos', 'continuaEstudando',
        'cidade', 'cep', 'bairro', 'idade', 'email', 'rg', 'descreva', 'cnh', 'curso', 'ano',
        'observacoesInternas',
      ];

      fieldsToUpdate.forEach(field => {
        if (data[field] !== undefined) {
          application[field] = data[field];
        }
      });

      await application.save({ transaction: t });

      if (Array.isArray(data.experiences)) {
        await ExperienceModel.destroy({ where: { applicationId: id }, transaction: t });

        if (data.experiences.length > 0) {
          const experiencesToCreate = data.experiences.map(exp => ({
            applicationId: id,
            company: exp.company || '',
            position: exp.position || '',
            startDate: exp.startDate || null,
            endDate: exp.endDate || null,
            description: exp.description || null,
          }));
          await ExperienceModel.bulkCreate(experiencesToCreate, { transaction: t });
        }
      }

      await t.commit();

      const depois = await ApplicationModel.findByPk(id, {
        include: [{ model: ExperienceModel, as: 'experiences' }],
      });

      await logAudit({
        req,
        acao: 'UPDATE_APPLICATION',
        entidade: 'Application',
        entidadeId: id,
        detalhes: {
          antes: { fullName: antes.fullName, status: antes.status, vaga: antes.nomeVaga },
          depois: { fullName: depois.fullName, status: depois.status, vaga: depois.nomeVaga },
        },
      });

      return depois.toJSON();
    } catch (error) {
      await t.rollback();
      throw error;
    }
  }
}

module.exports = UpdateApplication;
