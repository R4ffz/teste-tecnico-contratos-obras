import { NavLink, Outlet } from 'react-router-dom';

type NavItem = { to: string; label: string };
type NavGroup = { title: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    title: 'Contratos & Assinaturas',
    items: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/contratos', label: 'Contratos' },
      { to: '/templates', label: 'Templates' },
      { to: '/contratos/novo', label: 'Novo Contrato' },
      { to: '/assinaturas', label: 'Assinaturas' },
      { to: '/gerenciador', label: 'Gerenciador' },
    ],
  },
  {
    title: 'Obras & Configurações',
    items: [
      { to: '/obras', label: 'Obras' },
      { to: '/ordens-compra', label: 'Ordens de Compra' },
      { to: '/relatorios', label: 'Relatórios' },
      { to: '/parametrizacao', label: 'Parametrização' },
      { to: '/usuarios', label: 'Usuários' },
    ],
  },
];

export function AppShell() {
  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="flex w-72 shrink-0 flex-col bg-ink-900 text-paper">
        <div className="flex items-center gap-3 px-6 py-6">
          <span className="grid h-9 w-9 place-items-center rounded-md bg-signature font-display text-lg font-bold text-paper">
            C
          </span>
          <div className="leading-tight">
            <div className="font-display text-base font-semibold">Contratos</div>
            <div className="text-xs text-ink-300">&amp; Gestão de Obras</div>
          </div>
        </div>
        <nav className="flex-1 space-y-6 px-3 py-2">
          {groups.map((group) => (
            <div key={group.title}>
              <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
                {group.title}
              </div>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    className={({ isActive }) =>
                      `block rounded-md px-3 py-2 text-sm font-medium transition ${
                        isActive
                          ? 'bg-signature text-paper'
                          : 'text-ink-200 hover:bg-ink-800 hover:text-paper'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="px-6 py-4 text-xs text-ink-400">v0.1 · ambiente local</div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-10 py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
