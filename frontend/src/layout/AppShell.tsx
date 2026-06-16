import { NavLink, Outlet } from 'react-router-dom';

const nav = [
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/contratos', label: 'Contratos' },
  { to: '/templates', label: 'Templates' },
  { to: '/contratos/novo', label: 'Novo Contrato' },
  { to: '/assinaturas', label: 'Assinaturas' },
  { to: '/gerenciador', label: 'Gerenciador' },
  { to: '/obras', label: 'Obras' },
  { to: '/ordens-compra', label: 'Ordens de Compra' },
  { to: '/relatorios', label: 'Relatórios' },
  { to: '/parametrizacao', label: 'Parametrização' },
  { to: '/usuarios', label: 'Usuários' },
];

export function AppShell() {
  return (
    <div className="flex min-h-screen">
      <aside className="w-64 shrink-0 border-r border-slate-200 bg-white p-4">
        <div className="mb-6 px-2 text-lg font-bold text-brand-700">Contratos &amp; Obras</div>
        <nav className="space-y-1">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded-md px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-8">
        <Outlet />
      </main>
    </div>
  );
}
