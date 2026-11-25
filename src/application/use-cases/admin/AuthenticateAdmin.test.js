const bcrypt = require('bcryptjs');
const tokenService = require('../../../infrastructure/security/TokenService');
const AuthenticateAdmin = require('./AuthenticateAdmin');
const AdminUserModel = require('../../../infrastructure/database/models/AdminUserModel');

jest.mock('../../../infrastructure/database/models/AdminUserModel');
jest.mock('../../../infrastructure/security/auditLogger', () => ({
  logAudit: jest.fn().mockResolvedValue(true),
}));

describe('AuthenticateAdmin Use Case', () => {
  let authenticateAdmin;

  beforeEach(() => {
    jest.clearAllMocks();
    authenticateAdmin = new AuthenticateAdmin();
  });

  it('deve autenticar um admin com credenciais válidas e retornar tokens', async () => {
    const senhaHash = await bcrypt.hash('SenhaForte123', 8);
    const mockUser = {
      id: 'mock-uuid-admin',
      nome: 'Admin Formel D',
      email: 'admin@formeld.com',
      senhaHash,
      role: 'admin',
      ativo: true,
      ultimoLogin: null,
      save: jest.fn().mockResolvedValue(true),
    };

    AdminUserModel.findOne.mockResolvedValue(mockUser);

    const result = await authenticateAdmin.execute({
      email: 'admin@formeld.com',
      senha: 'SenhaForte123',
    });

    expect(result.user.email).toBe('admin@formeld.com');
    expect(result.user.role).toBe('admin');
    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();

    const decoded = tokenService.verifyAccessToken(result.accessToken);
    expect(decoded.id).toBe('mock-uuid-admin');
    expect(decoded.role).toBe('admin');
  });

  it('deve rejeitar senha inválida', async () => {
    const senhaHash = await bcrypt.hash('SenhaCerta', 8);
    const mockUser = {
      id: 'mock-uuid',
      nome: 'Admin',
      email: 'admin@formeld.com',
      senhaHash,
      ativo: true,
      save: jest.fn(),
    };

    AdminUserModel.findOne.mockResolvedValue(mockUser);

    await expect(
      authenticateAdmin.execute({ email: 'admin@formeld.com', senha: 'SenhaErrada' })
    ).rejects.toThrow('Credenciais inválidas.');
  });

  it('deve rejeitar usuário inativo', async () => {
    const senhaHash = await bcrypt.hash('SenhaCerta', 8);
    const mockUser = {
      id: 'mock-uuid',
      nome: 'Admin',
      email: 'admin@formeld.com',
      senhaHash,
      ativo: false,
    };

    AdminUserModel.findOne.mockResolvedValue(mockUser);

    await expect(
      authenticateAdmin.execute({ email: 'admin@formeld.com', senha: 'SenhaCerta' })
    ).rejects.toThrow('Usuário inativo. Contate o administrador.');
  });
});
