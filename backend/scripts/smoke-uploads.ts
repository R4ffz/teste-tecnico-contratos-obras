import { AddressInfo } from 'node:net';
import { createApp } from '../src/app';
import { prisma } from '../src/config/prisma';

const app = createApp();

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(`FALHA: ${message}`);
}

async function readJson(response: Response) {
  const body = await response.json().catch(() => ({}));
  return { status: response.status, body } as { status: number; body: Record<string, unknown> };
}

function fileForm(entityType: string, entityId: string, type: string, name: string) {
  const form = new FormData();
  form.append('entityType', entityType);
  form.append('entityId', entityId);
  form.append('file', new Blob([new Uint8Array([1, 2, 3, 4, 5])], { type }), name);
  return form;
}

async function main() {
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/api`;

  try {
    const login = await readJson(
      await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@aurora.local', password: 'senha123' }),
      }),
    );
    const auth = { Authorization: `Bearer ${login.body.accessToken as string}` };
    const companyId = (login.body.user as Record<string, unknown>).companyId as string;

    const obra = await prisma.obra.findFirst({ where: { company: { users: { some: { email: 'admin@aurora.local' } } } } });
    assert(obra, 'obra de demonstração encontrada');

    const attach = await readJson(
      await fetch(`${base}/uploads`, { method: 'POST', headers: auth, body: fileForm('obra', obra!.id, 'image/png', 'foto.png') }),
    );
    assert(attach.status === 201, `anexar arquivo (${attach.status})`);
    const up = attach.body.upload as Record<string, unknown>;
    assert(up.companyId === companyId, 'metadata: companyId');
    assert(up.entityType === 'obra' && up.entityId === obra!.id, 'metadata: entidade/entityId');
    assert(Boolean(up.filename) && Boolean(up.path) && up.mimeType === 'image/png' && Number(up.size) === 5, 'metadata: filename/path/mime/size');
    assert(Boolean(up.uploadedById), 'metadata: userId');
    const uploadId = up.id as string;

    const dbRow = await prisma.upload.findUnique({ where: { id: uploadId } });
    assert(dbRow, 'arquivo salvo com metadata no banco');

    const listed = await readJson(await fetch(`${base}/uploads?entityType=obra&entityId=${obra!.id}`, { headers: auth }));
    assert((listed.body.uploads as unknown[]).some((u) => (u as Record<string, unknown>).id === uploadId), 'lista de uploads da entidade');

    const download = await fetch(`${base}/uploads/${uploadId}/download`, { headers: auth });
    assert(download.status === 200, `download (${download.status})`);
    const bytes = await download.arrayBuffer();
    assert(bytes.byteLength === 5, 'conteudo do arquivo baixado');

    const wrongType = await fetch(`${base}/uploads`, { method: 'POST', headers: auth, body: fileForm('obra', obra!.id, 'text/plain', 'x.txt') });
    assert(wrongType.status === 400, `tipo nao permitido deve 400 (${wrongType.status})`);

    const badEntity = await fetch(`${base}/uploads`, {
      method: 'POST',
      headers: auth,
      body: fileForm('obra', '00000000-0000-0000-0000-000000000000', 'image/png', 'a.png'),
    });
    assert(badEntity.status === 404, `entidade inexistente deve 404 (${badEntity.status})`);

    const stamp = Date.now();
    const register = await readJson(
      await fetch(`${base}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyName: `Empresa Up ${stamp}`, name: 'Admin Up', email: `adminup_${stamp}@x.local`, password: 'senha123' }),
      }),
    );
    const otherAuth = { Authorization: `Bearer ${register.body.accessToken as string}` };

    const crossAttach = await fetch(`${base}/uploads`, { method: 'POST', headers: otherAuth, body: fileForm('obra', obra!.id, 'image/png', 'b.png') });
    assert(crossAttach.status === 404, `anexar em entidade de outra empresa deve 404 (${crossAttach.status})`);

    const crossDownload = await fetch(`${base}/uploads/${uploadId}/download`, { headers: otherAuth });
    assert(crossDownload.status === 404, `download de outra empresa deve 404 (${crossDownload.status})`);

    const del = await fetch(`${base}/uploads/${uploadId}`, { method: 'DELETE', headers: auth });
    assert(del.status === 204, `remover arquivo (${del.status})`);
    const afterDelete = await prisma.upload.findUnique({ where: { id: uploadId } });
    assert(afterDelete === null, 'metadata removida do banco');

    console.log('SMOKE UPLOADS: OK — metadata, validação, isolamento e download validados.');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
