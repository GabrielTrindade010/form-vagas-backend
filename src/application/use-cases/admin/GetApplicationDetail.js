const ApplicationModel = require('../../../infrastructure/database/models/ApplicationModel');
const ExperienceModel = require('../../../infrastructure/database/models/ExperienceModel');
const ApplicationStatusHistoryModel = require('../../../infrastructure/database/models/ApplicationStatusHistoryModel');

class GetApplicationDetail {
  async execute(id) {
    if (!id) {
      throw new Error('ID da candidatura é obrigatório.');
    }

    const application = await ApplicationModel.findByPk(id, {
      include: [
        {
          model: ExperienceModel,
          as: 'experiences',
          required: false,
        },
        {
          model: ApplicationStatusHistoryModel,
          as: 'statusHistories',
          required: false,
          order: [['createdAt', 'DESC']],
        },
      ],
    });

    if (!application) {
      throw new Error('Candidatura não encontrada.');
    }

    return application.toJSON();
  }
}

module.exports = GetApplicationDetail;
