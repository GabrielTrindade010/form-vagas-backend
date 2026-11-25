const bcrypt = require('bcryptjs');
const AdminUserModel = require('../../infrastructure/database/models/AdminUserModel');
const AuditLogModel = require('../../infrastructure/database/models/AuditLogModel');
const { logAudit } = require('../../infrastructure/security/auditLogger');

class AdminManagementController {
  // Usuários Administrativos
  async listUsers(req, res) {
    try {
      const users = await AdminUserModel.findAll({
        attributes: ['id', 'nome', 'email', 'role', 'ativo', 'ultimoLogin', 'createdAt'],
        order: [['createdAt', 'DESC']],
      });
      return res.status(200).json({ users });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao listar usuários.' });
    }
  }

  async createUser(req, res) {
    try {
      const { nome, email, senha, role } = req.body;
      if (!nome || !email || !senha) {
        return res.status(400).json({ error: 'Nome, e-mail e senha são obrigatórios.' });
      }

      const existing = await AdminUserModel.findOne({ where: { email } });
      if (existing) {
        return res.status(400).json({ error: 'Já existe um usuário cadastrado com este e-mail.' });
      }

      const senhaHash = await bcrypt.hash(senha, 12);
      const newUser = await AdminUserModel.create({
        nome,
        email,
        senhaHash,
        role: role || 'recrutador',
        ativo: true,
      });

      await logAudit({
        req,
        acao: 'CREATE_USER',
        entidade: 'AdminUser',
        entidadeId: newUser.id,
        detalhes: { nome, email, role: newUser.role },
      });

      return res.status(201).json({
        message: 'Usuário criado com sucesso.',
        user: {
          id: newUser.id,
          nome: newUser.nome,
          email: newUser.email,
          role: newUser.role,
          ativo: newUser.ativo,
        },
      });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao criar usuário.' });
    }
  }

  async toggleUserStatus(req, res) {
    try {
      const { id } = req.params;
      if (req.user.id === id) {
        return res.status(400).json({ error: 'Não é possível desativar o próprio usuário logado.' });
      }

      const user = await AdminUserModel.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado.' });
      }

      user.ativo = !user.ativo;
      await user.save();

      await logAudit({
        req,
        acao: 'TOGGLE_USER_STATUS',
        entidade: 'AdminUser',
        entidadeId: id,
        detalhes: { ativo: user.ativo },
      });

      return res.status(200).json({
        message: `Usuário ${user.ativo ? 'ativado' : 'desativado'} com sucesso.`,
        user: { id: user.id, ativo: user.ativo },
      });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao alterar status do usuário.' });
    }
  }

  async resetPassword(req, res) {
    try {
      const { id } = req.params;
      const { novaSenha } = req.body;

      if (!novaSenha || novaSenha.length < 6) {
        return res.status(400).json({ error: 'A nova senha deve ter no mínimo 6 caracteres.' });
      }

      const user = await AdminUserModel.findByPk(id);
      if (!user) {
        return res.status(404).json({ error: 'Usuário não encontrado.' });
      }

      user.senhaHash = await bcrypt.hash(novaSenha, 12);
      await user.save();

      await logAudit({
        req,
        acao: 'RESET_PASSWORD',
        entidade: 'AdminUser',
        entidadeId: id,
      });

      return res.status(200).json({ message: 'Senha redefinida com sucesso.' });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao redefinir senha.' });
    }
  }

  // Logs de Auditoria
  async listAuditLogs(req, res) {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
      const offset = (page - 1) * limit;

      const { count, rows } = await AuditLogModel.findAndCountAll({
        limit,
        offset,
        order: [['createdAt', 'DESC']],
      });

      return res.status(200).json({
        total: count,
        page,
        totalPages: Math.ceil(count / limit),
        data: rows,
      });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao listar logs de auditoria.' });
    }
  }
}

module.exports = new AdminManagementController();
