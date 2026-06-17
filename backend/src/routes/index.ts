import { Router } from 'express';
import { authRouter } from '../modules/auth/auth.routes';
import { companiesRouter } from '../modules/companies/companies.routes';
import { usersRouter } from '../modules/users/users.routes';
import { contractsRouter } from '../modules/contracts/contracts.routes';
import { templatesRouter } from '../modules/templates/templates.routes';
import { signaturesRouter } from '../modules/signatures/signatures.routes';
import { publicSignRouter } from '../modules/signatures/signatures.public.routes';
import { obrasRouter } from '../modules/obras/obras.routes';
import { purchaseOrdersRouter } from '../modules/purchase-orders/purchase-orders.routes';
import { uploadsRouter } from '../modules/uploads/uploads.routes';
import { dashboardRouter } from '../modules/dashboard/dashboard.routes';
import { reportsRouter } from '../modules/reports/reports.routes';
import { settingsRouter } from '../modules/settings/settings.routes';
import { auditRouter } from '../modules/audit/audit.routes';

export const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'contratos-orcamentos-api',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRouter);
router.use('/companies', companiesRouter);
router.use('/users', usersRouter);
router.use('/contracts', contractsRouter);
router.use('/templates', templatesRouter);
router.use('/signatures', signaturesRouter);
router.use('/public/sign', publicSignRouter);
router.use('/obras', obrasRouter);
router.use('/purchase-orders', purchaseOrdersRouter);
router.use('/uploads', uploadsRouter);
router.use('/dashboard', dashboardRouter);
router.use('/reports', reportsRouter);
router.use('/settings', settingsRouter);
router.use('/audit', auditRouter);
