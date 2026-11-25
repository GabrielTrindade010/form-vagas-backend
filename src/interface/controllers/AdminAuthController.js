const AuthenticateAdmin = require('../../application/use-cases/admin/AuthenticateAdmin');
const tokenService = require('../../infrastructure/security/TokenService');
const AdminUserModel = require('../../infrastructure/database/models/AdminUserModel');
const { logAudit } = require('../../infrastructure/security/auditLogger');

class AdminAuthController {
  constructor() {
    this.authenticateAdmin = new AuthenticateAdmin();
  }

  async login(req, res) {
    try {
      const { email, senha, password } = req.body;
      const pass = senha || password;
      const result = await this.authenticateAdmin.execute({ email, senha: pass, req });

      // Cookie seguro com Refresh Token
      res.cookie('adminRefreshToken', result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 dias
      });

      return res.status(200).json({
        message: 'Login realizado com sucesso',
        user: result.user,
        accessToken: result.accessToken,
      });
    } catch (error) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: error.message,
      });
    }
  }

  async refresh(req, res) {
    try {
      const refreshToken = req.cookies?.adminRefreshToken || req.body?.refreshToken;
      if (!refreshToken) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Refresh token não fornecido.',
        });
      }

      const payload = tokenService.verifyRefreshToken(refreshToken);
      if (!payload) {
        return res.status(401).json({
          error: 'TokenExpired',
          message: 'Refresh token inválido ou expirado.',
        });
      }

      const user = await AdminUserModel.findByPk(payload.id);
      if (!user || !user.ativo) {
        return res.status(401).json({
          error: 'Unauthorized',
          message: 'Usuário não encontrado ou inativo.',
        });
      }

      const newAccessToken = tokenService.generateAccessToken(user);
      const newRefreshToken = tokenService.generateRefreshToken(user);

      res.cookie('adminRefreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      return res.status(200).json({
        accessToken: newAccessToken,
        user: {
          id: user.id,
          nome: user.nome,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      return res.status(500).json({
        error: 'InternalServerError',
        message: 'Erro ao renovar token de acesso.',
      });
    }
  }

  async logout(req, res) {
    try {
      if (req.user) {
        await logAudit({
          req,
          adminId: req.user.id,
          adminNome: req.user.nome,
          acao: 'LOGOUT',
          entidade: 'AdminUser',
          entidadeId: req.user.id,
        });
      }

      res.clearCookie('adminRefreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });

      return res.status(200).json({ message: 'Logout efetuado com sucesso.' });
    } catch (error) {
      return res.status(500).json({ error: 'Erro ao efetuar logout.' });
    }
  }

  async me(req, res) {
    return res.status(200).json({ user: req.user });
  }
}

module.exports = new AdminAuthController();
