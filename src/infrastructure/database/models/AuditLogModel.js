const { DataTypes } = require('sequelize');
const sequelize = require('../index');

const AuditLogModel = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  adminId: {
    type: DataTypes.UUID,
    allowNull: true,
  },
  adminNome: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  acao: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  entidade: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  entidadeId: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  detalhes: {
    type: DataTypes.JSON,
    allowNull: true,
  },
  ip: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  userAgent: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  tableName: 'audit_logs',
  timestamps: true,
  updatedAt: false,
});

module.exports = AuditLogModel;
