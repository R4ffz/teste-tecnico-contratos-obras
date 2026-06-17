import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '../lib/cn';
import { useAuthStore } from '../stores/authStore';
import { useUiStore } from '../stores/uiStore';
import { IconMenu, IconSearch } from '../components/ui/icons';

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

function NavRail({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-6 py-6">
        <span className="grid h-9 w-9 shrink-0 -rotate-3 place-items-center rounded-[5px] border border-signature-400/60 bg-signature-600 font-display text-lg font-bold tracking-tight text-paper shadow-[0_1px_0_rgba(0,0,0,0.3)]">
          C
        </span>
        <div className="leading-tight">
          <div className="font-display text-base font-semibold text-paper">Contratos</div>
          <div className="eyebrow text-signature-300">Mesa de trabalho</div>
        </div>
      </div>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-2">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'block border-l-2 px-3 py-2 text-sm transition',
                      isActive
                        ? 'border-signature-500 bg-signature-600/25 font-semibold text-paper'
                        : 'border-transparent font-medium text-ink-200 hover:border-ink-600 hover:bg-ink-800 hover:text-paper',
                    )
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
    </div>
  );
}

function UserMenu() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const initial = user?.name?.charAt(0).toUpperCase() ?? 'C';

  return (
    <div className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-ink-900 text-sm font-semibold text-paper">
        {initial}
      </span>
      <div className="hidden text-sm leading-tight sm:block">
        <div className="font-medium text-ink-800">{user?.name ?? 'Conta'}</div>
        <div className="text-xs text-ink-500">{user?.email ?? 'não autenticado'}</div>
      </div>
      {user ? (
        <button
          type="button"
          onClick={logout}
          className="ml-1 rounded-md px-2 py-1 text-xs font-medium text-ink-500 hover:bg-ink-100 hover:text-vencido"
        >
          Sair
        </button>
      ) : null}
    </div>
  );
}

export function AppShell() {
  const sidebarOpen = useUiStore((state) => state.sidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const closeSidebar = useUiStore((state) => state.closeSidebar);

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="hidden w-72 shrink-0 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto bg-ink-900">
          <NavRail />
        </div>
      </aside>

      {sidebarOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink-900/50" onClick={closeSidebar} aria-hidden="true" />
          <div className="absolute left-0 top-0 h-full w-72 bg-ink-900 shadow-pop">
            <NavRail onNavigate={closeSidebar} />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-ink-200 bg-paper/90 px-4 backdrop-blur lg:px-6">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Abrir menu"
            className="rounded-md p-2 text-ink-600 hover:bg-ink-100 lg:hidden"
          >
            <IconMenu />
          </button>
          <div className="font-display text-sm font-semibold text-ink-900 lg:hidden">
            Contratos &amp; Obras
          </div>
          <div className="mr-auto hidden items-baseline gap-2 lg:flex">
            <span className="eyebrow text-ink-400">Escritório</span>
            <span className="font-display text-sm font-semibold text-ink-700">Contratos &amp; Obras</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <label className="hidden items-center gap-2 rounded-md border border-ink-300 bg-surface px-3 py-1.5 text-sm text-ink-500 sm:flex">
              <IconSearch className="text-ink-400" />
              <input
                type="search"
                placeholder="Buscar contratos, obras, O.C..."
                aria-label="Busca global"
                className="w-52 bg-transparent placeholder:text-ink-400 focus:outline-none"
              />
              <kbd className="ui-num rounded border border-ink-200 bg-ink-50 px-1.5 text-[10px] leading-5 text-ink-400">
                ⌘K
              </kbd>
            </label>
            <UserMenu />
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-5 py-7 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
