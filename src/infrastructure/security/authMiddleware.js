const tokenService = require('../security/TokenService');
const AdminUserModel = require('../database/models/AdminUserModel');

const authMiddleware = async (req, res, next) => {
    try {
        let token = null;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        } else if (req.cookies && req.cookies.adminAccessToken) {
            token = req.cookies.adminAccessToken;
        }

        if (!token) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Acesso não autorizado. Token não fornecido.',
            });
        }

        const payload = tokenService.verifyAccessToken(token);
        if (!payload) {
            console.log('authMiddleware: verifyAccessToken returned null for token:', token);
            return res.status(401).json({
                error: 'TokenExpired',
                message: 'Sessão expirada ou token inválido.',
            });
        }

        const user = await AdminUserModel.findByPk(payload.id);
        if (!user || !user.ativo) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Usuário inativo ou inexistente.',
            });
        }

        req.user = {
            id: user.id,
            nome: user.nome,
            email: user.email,
            role: user.role,
        };

        next();
    } catch (error) {
        console.error('Erro no authMiddleware:', error);
        return res.status(500).json({
            error: 'InternalServerError',
            message: 'Erro interno ao validar autenticação.',
        });
    }
};

const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Você não tem permissão para realizar esta ação.',
            });
        }
        next();
    };
};

module.exports = {
    authMiddleware,
    requireRole,
};

