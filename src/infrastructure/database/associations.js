const ApplicationModel = require('./models/ApplicationModel');
const ExperienceModel = require('./models/ExperienceModel');

let associationsInitialized = false;

function setupAssociations() {
  if (associationsInitialized) {
    return;
  }
  
  if (!ApplicationModel.associations.experiences) {
    ApplicationModel.hasMany(ExperienceModel, { as: 'experiences', foreignKey: 'applicationId' });
  }
  if (!ExperienceModel.associations.application) {
    ExperienceModel.belongsTo(ApplicationModel, { foreignKey: 'applicationId' });
  }
  
  associationsInitialized = true;
}

module.exports = { setupAssociations };

