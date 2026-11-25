const { DataTypes } = require('sequelize');
const sequelize = require('../index');

const ApplicationStatusHistoryModel = sequelize.define('ApplicationStatusHistory', {
    id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
    },
    applicationId: {
        type: DataTypes.UUID,
        allowNull: false,
    },
    adminId: {
        type: DataTypes.UUID,
        allowNull: true,
    },
    adminNome: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    statusDe: {
        type: DataTypes.STRING,
        allowNull: true,
    },
    statusPara: {
        type: DataTypes.STRING,
        allowNull: false,
    },
    observacao: {
        type: DataTypes.TEXT,
        allowNull: true,
    },
}, {
    tableName: 'application_status_histories',
    timestamps: true,
    updatedAt: false,
});

module.exports = ApplicationStatusHistoryModel;

