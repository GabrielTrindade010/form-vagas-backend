const bcrypt = require('bcryptjs');
const tokenService = require('../../../infrastructure/security/TokenService');
const AdminUserModel = require('../../../infrastructure/database/models/AdminUserModel');
const { logAudit } = require('../../../infrastructure/security/auditLogger');

class AuthenticateAdmin {
    async execute({ email, senha, req }) {
        if (!email || !senha) {
            throw new Error('E-mail e senha são obrigatórios.');
        }

        const user = await AdminUserModel.findOne({ where: { email } });
        if (!user) {
            await logAudit({
                req,
                acao: 'LOGIN_FALHA',
                entidade: 'AdminUser',
                detalhes: { motivo: 'Usuário não encontrado', email },
            });
            throw new Error('Credenciais inválidas.');
        }

        if (!user.ativo) {
            await logAudit({
                req,
                adminId: user.id,
                adminNome: user.nome,
                acao: 'LOGIN_BLOQUEADO',
                entidade: 'AdminUser',
                entidadeId: user.id,
                detalhes: { motivo: 'Usuário inativo' },
            });
            throw new Error('Usuário inativo. Contate o administrador.');
        }

        const senhaValida = await bcrypt.compare(senha, user.senhaHash);
        if (!senhaValida) {
            await logAudit({
                req,
                adminId: user.id,
                adminNome: user.nome,
                acao: 'LOGIN_FALHA',
                entidade: 'AdminUser',
                entidadeId: user.id,
                detalhes: { motivo: 'Senha incorreta' },
            });
            throw new Error('Credenciais inválidas.');
        }

        user.ultimoLogin = new Date();
        await user.save();

        const accessToken = tokenService.generateAccessToken(user);
        const refreshToken = tokenService.generateRefreshToken(user);

        await logAudit({
            req,
            adminId: user.id,
            adminNome: user.nome,
            acao: 'LOGIN_SUCESSO',
            entidade: 'AdminUser',
            entidadeId: user.id,
        });

        return {
            user: {
                id: user.id,
                nome: user.nome,
                email: user.email,
                role: user.role,
            },
            accessToken,
            refreshToken,
        };
    }
}

module.exports = AuthenticateAdmin;

