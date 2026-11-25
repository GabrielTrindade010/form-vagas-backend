const { DataTypes } = require('sequelize');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const tables = await queryInterface.showAllTables();
    const tableNames = Array.isArray(tables) ? tables.map(t => typeof t === 'object' ? Object.values(t)[0] : t) : [];

    if (!tableNames.includes('applications')) {
      await queryInterface.createTable('applications', {
        id: { type: DataTypes.CHAR(36), primaryKey: true },
        entrevistador: { type: DataTypes.STRING, allowNull: false },
        nomeVaga: { type: DataTypes.STRING, allowNull: false },
        fullName: { type: DataTypes.STRING, allowNull: false },
        phone: { type: DataTypes.STRING, allowNull: false },
        foneRes: { type: DataTypes.STRING, allowNull: true },
        foneRecado: { type: DataTypes.STRING, allowNull: true },
        falarCom: { type: DataTypes.STRING, allowNull: true },
        dataNascimento: { type: DataTypes.DATEONLY, allowNull: true },
        estadoNasceu: { type: DataTypes.STRING, allowNull: true },
        cidadeNasceu: { type: DataTypes.STRING, allowNull: true },
        estadoCivil: { type: DataTypes.STRING, allowNull: true },
        nomePai: { type: DataTypes.STRING, allowNull: true },
        nomeMae: { type: DataTypes.STRING, allowNull: true },
        endereco: { type: DataTypes.STRING, allowNull: true },
        numero: { type: DataTypes.STRING, allowNull: true },
        complemento: { type: DataTypes.STRING, allowNull: true },
        rgDataEmissao: { type: DataTypes.DATEONLY, allowNull: true },
        rgEstadoEmissor: { type: DataTypes.STRING, allowNull: true },
        cnhValidade: { type: DataTypes.DATEONLY, allowNull: true },
        cnhCategoria: { type: DataTypes.STRING, allowNull: true },
        cpf: { type: DataTypes.STRING, allowNull: true },
        raca: { type: DataTypes.STRING, allowNull: true },
        pis: { type: DataTypes.STRING, allowNull: true },
        trabalhouNaEmpresa: { type: DataTypes.BOOLEAN, defaultValue: false },
        parentesNaEmpresa: { type: DataTypes.BOOLEAN, defaultValue: false },
        portadorDeficiencia: { type: DataTypes.BOOLEAN, defaultValue: false },
        trabalhoTurnos: { type: DataTypes.BOOLEAN, defaultValue: false },
        trabalhoTemporario: { type: DataTypes.BOOLEAN, defaultValue: false },
        tamanhoCalca: { type: DataTypes.STRING, allowNull: true },
        tamanhoCamiseta: { type: DataTypes.STRING, allowNull: true },
        tamanhoSapato: { type: DataTypes.STRING, allowNull: true },
        escolaridade: { type: DataTypes.STRING, allowNull: true },
        outrosCursos: { type: DataTypes.STRING, allowNull: true },
        continuaEstudando: { type: DataTypes.BOOLEAN, defaultValue: false },
        cidade: { type: DataTypes.STRING, allowNull: true },
        cep: { type: DataTypes.STRING, allowNull: true },
        bairro: { type: DataTypes.STRING, allowNull: true },
        idade: { type: DataTypes.INTEGER, allowNull: true },
        email: { type: DataTypes.STRING, allowNull: true },
        rg: { type: DataTypes.STRING, allowNull: true },
        descreva: { type: DataTypes.TEXT, allowNull: true },
        cnh: { type: DataTypes.STRING, allowNull: true },
        curso: { type: DataTypes.STRING, allowNull: true },
        ano: { type: DataTypes.STRING, allowNull: true },
        status: {
          type: DataTypes.ENUM(
            'novo',
            'em_analise',
            'entrevista_agendada',
            'aprovado',
            'reprovado',
            'banco_de_talentos',
            'contratado'
          ),
          defaultValue: 'novo',
          allowNull: false,
        },
        observacoesInternas: { type: DataTypes.TEXT, allowNull: true },
        pdfPath: { type: DataTypes.STRING, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
        updatedAt: { type: DataTypes.DATE, allowNull: false },
        deletedAt: { type: DataTypes.DATE, allowNull: true },
      });
    } else {
      const desc = await queryInterface.describeTable('applications');
      if (!desc.status) {
        await queryInterface.addColumn('applications', 'status', {
          type: DataTypes.ENUM(
            'novo',
            'em_analise',
            'entrevista_agendada',
            'aprovado',
            'reprovado',
            'banco_de_talentos',
            'contratado'
          ),
          defaultValue: 'novo',
          allowNull: false,
        });
      }
      if (!desc.observacoesInternas) {
        await queryInterface.addColumn('applications', 'observacoesInternas', {
          type: DataTypes.TEXT,
          allowNull: true,
        });
      }
      if (!desc.deletedAt) {
        await queryInterface.addColumn('applications', 'deletedAt', {
          type: DataTypes.DATE,
          allowNull: true,
        });
      }
    }

    try {
      await queryInterface.addIndex('applications', ['fullName']);
      await queryInterface.addIndex('applications', ['cpf']);
      await queryInterface.addIndex('applications', ['nomeVaga']);
      await queryInterface.addIndex('applications', ['entrevistador']);
      await queryInterface.addIndex('applications', ['status']);
      await queryInterface.addIndex('applications', ['createdAt']);
    } catch (e) {
      // ignora se índice já existir
    }

    if (!tableNames.includes('experiences')) {
      await queryInterface.createTable('experiences', {
        id: { type: DataTypes.CHAR(36), primaryKey: true },
        applicationId: {
          type: DataTypes.CHAR(36),
          allowNull: false,
          references: { model: 'applications', key: 'id' },
          onDelete: 'CASCADE',
        },
        company: { type: DataTypes.STRING, allowNull: false },
        position: { type: DataTypes.STRING, allowNull: false },
        startDate: { type: DataTypes.DATEONLY, allowNull: false },
        endDate: { type: DataTypes.DATEONLY, allowNull: true },
        description: { type: DataTypes.TEXT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
        updatedAt: { type: DataTypes.DATE, allowNull: false },
      });
    }

    if (!tableNames.includes('admin_users')) {
      await queryInterface.createTable('admin_users', {
        id: { type: DataTypes.CHAR(36), primaryKey: true },
        nome: { type: DataTypes.STRING, allowNull: false },
        email: { type: DataTypes.STRING, allowNull: false, unique: true },
        senhaHash: { type: DataTypes.STRING, allowNull: false },
        role: {
          type: DataTypes.ENUM('admin', 'recrutador'),
          defaultValue: 'recrutador',
          allowNull: false,
        },
        ativo: { type: DataTypes.BOOLEAN, defaultValue: true, allowNull: false },
        ultimoLogin: { type: DataTypes.DATE, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
        updatedAt: { type: DataTypes.DATE, allowNull: false },
        deletedAt: { type: DataTypes.DATE, allowNull: true },
      });
      await queryInterface.addIndex('admin_users', ['email']);
    }

    if (!tableNames.includes('application_status_histories')) {
      await queryInterface.createTable('application_status_histories', {
        id: { type: DataTypes.CHAR(36), primaryKey: true },
        applicationId: {
          type: DataTypes.CHAR(36),
          allowNull: false,
          references: { model: 'applications', key: 'id' },
          onDelete: 'CASCADE',
        },
        adminId: { type: DataTypes.CHAR(36), allowNull: true },
        adminNome: { type: DataTypes.STRING, allowNull: true },
        statusDe: { type: DataTypes.STRING, allowNull: true },
        statusPara: { type: DataTypes.STRING, allowNull: false },
        observacao: { type: DataTypes.TEXT, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
      });
      await queryInterface.addIndex('application_status_histories', ['applicationId']);
    }

    if (!tableNames.includes('audit_logs')) {
      await queryInterface.createTable('audit_logs', {
        id: { type: DataTypes.CHAR(36), primaryKey: true },
        adminId: { type: DataTypes.CHAR(36), allowNull: true },
        adminNome: { type: DataTypes.STRING, allowNull: true },
        acao: { type: DataTypes.STRING, allowNull: false },
        entidade: { type: DataTypes.STRING, allowNull: false },
        entidadeId: { type: DataTypes.STRING, allowNull: true },
        detalhes: { type: DataTypes.JSON, allowNull: true },
        ip: { type: DataTypes.STRING, allowNull: true },
        userAgent: { type: DataTypes.STRING, allowNull: true },
        createdAt: { type: DataTypes.DATE, allowNull: false },
      });
      await queryInterface.addIndex('audit_logs', ['entidade', 'entidadeId']);
      await queryInterface.addIndex('audit_logs', ['createdAt']);
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('audit_logs');
    await queryInterface.dropTable('application_status_histories');
    await queryInterface.dropTable('admin_users');
    await queryInterface.dropTable('experiences');
    await queryInterface.dropTable('applications');
  },
};
