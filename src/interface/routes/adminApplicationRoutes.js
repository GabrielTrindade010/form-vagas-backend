const express = require('express');
const router = express.Router();
const adminAppController = require('../controllers/AdminApplicationController');
const adminManagementController = require('../controllers/AdminManagementController');
const { authMiddleware, requireRole } = require('../../infrastructure/security/authMiddleware');

// Protege todas as rotas com autenticação admin
router.use(authMiddleware);

// 1. Dashboard e métricas
router.get('/dashboard', (req, res) => adminAppController.dashboard(req, res));

// 2. Exportação
router.get('/export', (req, res) => adminAppController.export(req, res));

// 3. Ações em lote
router.post('/bulk', (req, res) => adminAppController.bulkActions(req, res));

// 4. Listagem e detalhe de candidaturas
router.get('/', (req, res) => adminAppController.list(req, res));
router.get('/:id', (req, res) => adminAppController.detail(req, res));

// 5. Edição e status
router.put('/:id', (req, res) => adminAppController.update(req, res));
router.patch('/:id/status', (req, res) => adminAppController.changeStatus(req, res));

// 6. Exclusão e LGPD (somente admin)
router.delete('/:id', requireRole('admin'), (req, res) => adminAppController.delete(req, res));
router.delete('/:id/anonymize', requireRole('admin'), (req, res) => adminAppController.anonymize(req, res));

// 7. PDF sob demanda e reenvio de e-mail
router.get('/:id/pdf', (req, res) => adminAppController.downloadPdf(req, res));
router.post('/:id/resend-email', (req, res) => adminAppController.resendEmail(req, res));

// 8. Gestão de Usuários Administrativos (somente role admin)
router.get('/users/all', requireRole('admin'), (req, res) => adminManagementController.listUsers(req, res));
router.post('/users/create', requireRole('admin'), (req, res) => adminManagementController.createUser(req, res));
router.patch('/users/:id/toggle-status', requireRole('admin'), (req, res) => adminManagementController.toggleUserStatus(req, res));
router.post('/users/:id/reset-password', requireRole('admin'), (req, res) => adminManagementController.resetPassword(req, res));

// 9. Logs de Auditoria (somente role admin)
router.get('/audit/logs', requireRole('admin'), (req, res) => adminManagementController.listAuditLogs(req, res));

module.exports = router;
