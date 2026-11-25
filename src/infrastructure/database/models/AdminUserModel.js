const { DataTypes } = require('sequelize');
const sequelize = require('../index');

const AdminUserModel = sequelize.define('AdminUser', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  nome: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    },
  },
  senhaHash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('admin', 'recrutador'),
    defaultValue: 'recrutador',
    allowNull: false,
  },
  ativo: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    allowNull: false,
  },
  ultimoLogin: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'admin_users',
  timestamps: true,
  paranoid: true,
});

module.exports = AdminUserModel;
