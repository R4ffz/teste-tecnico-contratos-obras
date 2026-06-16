import { Router } from 'express';

export const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'contratos-orcamentos-api',
    timestamp: new Date().toISOString(),
  });
});

// Rotas de domínio entram aqui nas próximas etapas:
// router.use('/auth', authRoutes);
// router.use('/contracts', contractRoutes);
// router.use('/templates', templateRoutes);
// router.use('/signatures', signatureRoutes);
// router.use('/obras', obraRoutes);
// router.use('/purchase-orders', purchaseOrderRoutes);
// router.use('/dashboard', dashboardRoutes);
