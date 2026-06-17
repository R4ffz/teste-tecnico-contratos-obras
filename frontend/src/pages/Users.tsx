import { useState } from 'react';
import { CompanyUser, createUser, deactivateUser, listUsers, updateUser } from '../api/users';
import { RecordHeader } from '../components/RecordHeader';
import { Button, Card, ErrorState, Input, Loading, Modal, Select, Table } from '../components/ui';
import { apiError, formatDate } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import { useAuthStore } from '../stores/authStore';

const ROLES = ['ADMIN', 'GESTOR', 'OPERADOR'];
const emptyForm = { name: '', email: '', password: '', role: 'OPERADOR' };

export function Users() {
  const me = useAuthStore((state) => state.user);
  const { data, loading, error, reload } = useAsync(listUsers, []);

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string>();

  function openCreate() {
    setEditId(null);
    setForm(emptyForm);
    setFormError(undefined);
    setOpen(true);
  }

  function openEdit(user: CompanyUser) {
    setEditId(user.id);
    setForm({ name: user.name, email: user.email, password: '', role: user.role });
    setFormError(undefined);
    setOpen(true);
  }

  async function submit() {
    setBusy(true);
    setFormError(undefined);
    try {
      if (editId) {
        await updateUser(editId, { name: form.name, role: form.role });
      } else {
        await createUser({ name: form.name, email: form.email, password: form.password, role: form.role });
      }
      setOpen(false);
      reload();
    } catch (err) {
      setFormError(apiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <RecordHeader
        eyebrow="Obras & Configurações"
        title="Gestão de usuários"
        actions={<Button onClick={openCreate}>Novo usuário</Button>}
      />

      {loading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <Card className="p-0">
          <Table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Situação</th>
                <th>Criado</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.map((user) => (
                <tr key={user.id}>
                  <td className="font-medium text-ink-900">{user.name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className="rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-600">
                      {user.role}
                    </span>
                  </td>
                  <td>
                    <span
                      className={
                        user.active
                          ? 'rounded-full bg-vigente-tint px-2.5 py-0.5 text-xs font-medium text-vigente'
                          : 'rounded-full bg-ink-100 px-2.5 py-0.5 text-xs font-medium text-ink-500'
                      }
                    >
                      {user.active ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="ui-num">{formatDate(user.createdAt)}</td>
                  <td className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(user)}>
                        Editar
                      </Button>
                      {user.active && user.id !== me?.id ? (
                        <Button size="sm" variant="ghost" onClick={() => deactivateUser(user.id).then(reload)}>
                          Desativar
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={editId ? 'Editar usuário' : 'Novo usuário'}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button disabled={busy || !form.name.trim() || (!editId && (!form.email.trim() || form.password.length < 6))} onClick={submit}>
              {editId ? 'Salvar' : 'Criar'}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <Input label="Nome" value={form.name} onChange={(event) => setForm((f) => ({ ...f, name: event.target.value }))} />
          {!editId ? (
            <>
              <Input label="E-mail" type="email" value={form.email} onChange={(event) => setForm((f) => ({ ...f, email: event.target.value }))} />
              <Input
                label="Senha"
                type="password"
                value={form.password}
                onChange={(event) => setForm((f) => ({ ...f, password: event.target.value }))}
                hint="Mínimo 6 caracteres"
              />
            </>
          ) : null}
          <Select label="Perfil" value={form.role} onChange={(event) => setForm((f) => ({ ...f, role: event.target.value }))}>
            {ROLES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          {formError ? <p className="text-sm text-vencido">{formError}</p> : null}
        </div>
      </Modal>
    </div>
  );
}
