import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './layout/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Login';
import { PublicSign } from './pages/PublicSign';
import { Dashboard } from './pages/Dashboard';
import { Contracts } from './pages/Contracts';
import { Templates } from './pages/Templates';
import { NewContract } from './pages/NewContract';
import { ContractDetail } from './pages/ContractDetail';
import { Signatures } from './pages/Signatures';
import { ContractManager } from './pages/ContractManager';
import { Obras } from './pages/Obras';
import { ObraDetail } from './pages/ObraDetail';
import { PurchaseOrders } from './pages/PurchaseOrders';
import { Reports } from './pages/Reports';
import { Settings } from './pages/Settings';
import { Users } from './pages/Users';
import { UiKit } from './pages/UiKit';

export const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/sign/:token', element: <PublicSign /> },
  {
    path: '/',
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: 'dashboard', element: <Dashboard /> },
          { path: 'contratos', element: <Contracts /> },
          { path: 'contratos/novo', element: <NewContract /> },
          { path: 'contratos/:id', element: <ContractDetail /> },
          { path: 'templates', element: <Templates /> },
          { path: 'assinaturas', element: <Signatures /> },
          { path: 'gerenciador', element: <ContractManager /> },
          { path: 'obras', element: <Obras /> },
          { path: 'obras/:id', element: <ObraDetail /> },
          { path: 'ordens-compra', element: <PurchaseOrders /> },
          { path: 'relatorios', element: <Reports /> },
          { path: 'parametrizacao', element: <Settings /> },
          { path: 'usuarios', element: <Users /> },
          { path: 'ui-kit', element: <UiKit /> },
        ],
      },
    ],
  },
]);
