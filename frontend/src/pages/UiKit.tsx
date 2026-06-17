import { ReactNode, useState } from 'react';
import { RecordHeader } from '../components/RecordHeader';
import {
  Button,
  Card,
  CardHeader,
  Checklist,
  Drawer,
  EmptyState,
  ErrorState,
  FilterBar,
  Input,
  LifecycleStepper,
  Loading,
  Modal,
  Select,
  StatCard,
  StatusBadge,
  Table,
  Timeline,
  Upload,
  VigenciaMeter,
} from '../components/ui';
import { STATUS, StatusKey } from '../lib/status';

const STATUS_KEYS = Object.keys(STATUS) as StatusKey[];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-500">{title}</h2>
      {children}
    </section>
  );
}

export function UiKit() {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="space-y-8">
      <RecordHeader
        eyebrow="Design system"
        title="Kit de componentes"
        meta={[
          { label: 'Tipografia', value: 'Space Grotesk · Hanken · Source Serif · IBM Plex Mono' },
          { label: 'Base', value: 'papel & tinta + argila' },
        ]}
      />

      <Section title="Botões">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primário</Button>
          <Button variant="secondary">Secundário</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Encerrar</Button>
          <Button size="sm">Pequeno</Button>
          <Button disabled>Desabilitado</Button>
        </div>
      </Section>

      <Section title="Estados de status">
        <div className="flex flex-wrap gap-2">
          {STATUS_KEYS.map((key) => (
            <StatusBadge key={key} status={key} />
          ))}
        </div>
      </Section>

      <Section title="Métricas (dados reais virão do backend)">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Contratos vigentes" value="—" />
          <StatCard label="Orçado x realizado" value="—" />
          <StatCard label="O.C. emitidas" value="—" />
        </div>
      </Section>

      <Section title="Formulário">
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Título" placeholder="Contrato de locação" />
            <Select label="Tipo">
              <option>Serviço</option>
              <option>Obra</option>
              <option>Locação</option>
            </Select>
            <Input type="date" label="Início" />
            <Input label="Valor" placeholder="0,00" hint="Formato decimal" />
          </div>
        </Card>
      </Section>

      <Section title="Filtros e tabela">
        <FilterBar>
          <Input label="Parte" placeholder="Nome/razão social" />
          <Select label="Status">
            <option>Todos</option>
            <option>Ativo</option>
            <option>Vencendo</option>
          </Select>
          <Button variant="secondary" size="sm">
            Filtrar
          </Button>
        </FilterBar>
        <Table>
          <thead>
            <tr>
              <th>Contrato</th>
              <th>Status</th>
              <th>Vigência</th>
              <th className="text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Locação Galpão Zona Norte</td>
              <td>
                <StatusBadge status="ATIVO" />
              </td>
              <td className="ui-num">610 dias</td>
              <td className="ui-num text-right">18.500,00</td>
            </tr>
            <tr>
              <td>Reforma Sede Administrativa</td>
              <td>
                <StatusBadge status="AGUARDANDO_ASSINATURA" />
              </td>
              <td className="ui-num">187 dias</td>
              <td className="ui-num text-right">240.000,00</td>
            </tr>
          </tbody>
        </Table>
      </Section>

      <Section title="Vigência e ciclo de vida">
        <Card className="space-y-5 p-5">
          <VigenciaMeter percent={35} days={120} />
          <VigenciaMeter percent={88} days={12} />
          <VigenciaMeter percent={100} days={-5} />
          <LifecycleStepper
            steps={[
              { label: 'Rascunho', state: 'done' },
              { label: 'Assinatura', state: 'current' },
              { label: 'Vigente', state: 'todo' },
              { label: 'Encerrado', state: 'todo' },
            ]}
          />
        </Card>
      </Section>

      <Section title="Roteiro e linha do tempo">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Roteiro de obra" subtitle="Checklist por fase" />
            <div className="p-5">
              <Checklist
                items={[
                  { label: 'Levantamento e escopo', status: 'done' },
                  { label: 'Fundação', status: 'done' },
                  { label: 'Instalações', status: 'in_progress' },
                  { label: 'Acabamentos', status: 'pending' },
                ]}
              />
            </div>
          </Card>
          <Card>
            <CardHeader title="Histórico" subtitle="Eventos recentes" />
            <div className="p-5">
              <Timeline
                items={[
                  { title: 'Contrato assinado', meta: 'hoje' },
                  { title: 'Enviado para assinatura', meta: '-2 d' },
                  { title: 'Rascunho criado', meta: '-5 d' },
                ]}
              />
            </div>
          </Card>
        </div>
      </Section>

      <Section title="Upload">
        <Upload files={[{ name: 'fachada-antes.jpg', size: 482311 }]} onRemove={() => undefined} />
      </Section>

      <Section title="Estados: carregando, vazio, erro">
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <Loading />
          </Card>
          <EmptyState title="Nenhum contrato" description="Crie o primeiro contrato a partir de um template." action={<Button size="sm">Novo contrato</Button>} />
          <ErrorState message="Não foi possível carregar os dados." onRetry={() => undefined} />
        </div>
      </Section>

      <Section title="Sobreposições">
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setModalOpen(true)}>
            Abrir modal
          </Button>
          <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
            Abrir painel
          </Button>
        </div>
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title="Encaminhar para assinatura"
          footer={
            <>
              <Button variant="ghost" onClick={() => setModalOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={() => setModalOpen(false)}>Confirmar</Button>
            </>
          }
        >
          <p className="text-sm text-ink-600">Escolha o canal de envio do link de assinatura.</p>
        </Modal>
        <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Detalhe da O.C.">
          <p className="text-sm text-ink-600">Painel contextual para visualização rápida.</p>
        </Drawer>
      </Section>
    </div>
  );
}
