const request = require('supertest');
const app = require('../../app');
const tokenService = require('../../infrastructure/security/TokenService');
const ApplicationModel = require('../../infrastructure/database/models/ApplicationModel');
const AdminUserModel = require('../../infrastructure/database/models/AdminUserModel');
const ApplicationStatusHistoryModel = require('../../infrastructure/database/models/ApplicationStatusHistoryModel');
const PdfLibService = require('../../infrastructure/pdf/PdfLibService');

jest.mock('../../infrastructure/database/models/ApplicationModel');
jest.mock('../../infrastructure/database/models/AdminUserModel');
jest.mock('../../infrastructure/database/models/ApplicationStatusHistoryModel');
jest.mock('../../infrastructure/security/auditLogger', () => ({
  logAudit: jest.fn().mockResolvedValue(true),
}));
jest.mock('../../infrastructure/pdf/PdfLibService', () => {
  return jest.fn().mockImplementation(() => {
    return {
      generateBuffer: jest.fn().mockResolvedValue(Buffer.from('%PDF-1.4 dummy content')),
      generate: jest.fn().mockResolvedValue('dummy.pdf'),
    };
  });
});

describe('Admin Endpoints Test Suite', () => {
  let adminToken;

  beforeAll(() => {
    adminToken = tokenService.generateAccessToken({
      id: 'admin-uuid-123',
      nome: 'Admin Teste',
      email: 'admin@formeld.com',
      role: 'admin',
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    AdminUserModel.findByPk.mockResolvedValue({
      id: 'admin-uuid-123',
      nome: 'Admin Teste',
      email: 'admin@formeld.com',
      role: 'admin',
      ativo: true,
    });
  });

  it('GET /api/admin/applications - deve retornar lista paginada e mascarada', async () => {
    ApplicationModel.findAndCountAll.mockResolvedValue({
      count: 1,
      rows: [
        {
          id: 'app-uuid-1',
          fullName: 'Candidato Um',
          nomeVaga: 'Mecânico',
          entrevistador: 'Daniel Nascimento',
          phone: '11999999999',
          cpf: '12345678900',
          toJSON: () => ({
            id: 'app-uuid-1',
            fullName: 'Candidato Um',
            nomeVaga: 'Mecânico',
            entrevistador: 'Daniel Nascimento',
            phone: '11999999999',
            cpf: '12345678900',
            status: 'novo',
          }),
        },
      ],
    });

    const res = await request(app)
      .get('/api/admin/applications')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data[0].fullName).toBe('Candidato Um');
    expect(res.body.data[0].cpfMascarado).toContain('.***.***-');
    expect(res.body.data[0].cpf).toBeUndefined();
  });

  it('GET /api/admin/applications/:id/pdf - deve retornar buffer gerado sob demanda', async () => {
    ApplicationModel.findByPk.mockResolvedValue({
      id: 'app-uuid-1',
      fullName: 'Candidato Um',
    });

    const res = await request(app)
      .get('/api/admin/applications/app-uuid-1/pdf')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.header['content-type']).toBe('application/pdf');
    expect(res.header['content-disposition']).toContain('Ficha_Candidato_Um.pdf');
  });

  it('PATCH /api/admin/applications/:id/status - deve alterar status com sucesso', async () => {
    const mockApp = {
      id: 'app-uuid-1',
      status: 'novo',
      save: jest.fn().mockResolvedValue(true),
      toJSON: () => ({ id: 'app-uuid-1', status: 'em_analise' }),
    };

    ApplicationModel.findByPk.mockResolvedValue(mockApp);

    const res = await request(app)
      .patch('/api/admin/applications/app-uuid-1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'em_analise', observacao: 'Em triagem técnica' });

    expect(res.status).toBe(200);
    expect(mockApp.status).toBe('em_analise');
    expect(res.body.message).toBe('Status alterado com sucesso.');
  });
});
