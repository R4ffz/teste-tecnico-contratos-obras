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

function tokenFromLink(link: string): string {
  return link.split('/sign/')[1];
}

async function main() {
  const server = app.listen(0);
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}/api`;

  try {
    const contract = await prisma.contract.findFirst({ where: { status: 'RASCUNHO' } });
    assert(contract, 'contrato RASCUNHO de demonstração encontrado');
    const contractId = contract!.id;

    const login = await readJson(
      await fetch(`${base}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@aurora.local', password: 'senha123' }),
      }),
    );
    assert(login.status === 200, `login admin (${login.status})`);
    const auth = { Authorization: `Bearer ${login.body.accessToken as string}` };

    const signers = [{ name: 'Signatário Teste', email: 'signer@ext.local', phone: '+5551999990000' }];

    const sendBoth = await readJson(
      await fetch(`${base}/signatures/contracts/${contractId}/both`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ signers }),
      }),
    );
    assert(sendBoth.status === 201, `enviar por ambos (${sendBoth.status})`);
    const requests = sendBoth.body.requests as Record<string, unknown>[];
    assert(requests.length === 1, 'uma solicitação criada');
    const attempts = requests[0].attempts as unknown[];
    assert(attempts.length === 2, 'ambos os canais registrados como tentativa (e-mail + whatsapp)');
    const link = requests[0].link as string;
    const token = tokenFromLink(link);
    assert(Boolean(token), 'link tokenizado gerado');

    const contractAfterSend = await prisma.contract.findUnique({ where: { id: contractId } });
    assert(contractAfterSend!.status === 'AGUARDANDO_ASSINATURA', 'contrato em AGUARDANDO_ASSINATURA');

    const history = await readJson(
      await fetch(`${base}/signatures/contracts/${contractId}`, { headers: auth }),
    );
    assert(
      Array.isArray(history.body.signatureRequests) &&
        (history.body.signatureRequests as unknown[]).length >= 1,
      'histórico de envios por contrato',
    );

    const publicView = await readJson(await fetch(`${base}/public/sign/${token}`));
    assert(publicView.status === 200, `view público (${publicView.status})`);
    assert(publicView.body.status === 'AGUARDANDO', 'status público AGUARDANDO');
    const leakedKeys = Object.keys(publicView.body).filter((k) =>
      ['companyId', 'token', 'id', 'signerEmail', 'signerPhone'].includes(k),
    );
    assert(leakedKeys.length === 0, `view público não vaza dados sensíveis (${leakedKeys.join(',')})`);
    const publicContract = publicView.body.contract as Record<string, unknown>;
    assert(!('id' in publicContract) && !('companyId' in publicContract), 'contrato público sem ids internos');

    const sign = await readJson(
      await fetch(`${base}/public/sign/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signerName: 'Signatário Teste' }),
      }),
    );
    assert(sign.status === 200 && sign.body.contractSigned === true, 'assinatura conclui e marca contrato assinado');

    const signedContract = await prisma.contract.findUnique({ where: { id: contractId } });
    assert(signedContract!.status === 'ASSINADO', 'contrato movido para ASSINADO');
    assert(signedContract!.signedAt !== null, 'signedAt registrado');

    const signedEvent = await prisma.auditLog.findFirst({
      where: { action: 'contract.signed', entityId: contractId },
    });
    assert(signedEvent, 'evento interno contract.signed registrado no audit');

    const signAgain = await fetch(`${base}/public/sign/${token}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert(signAgain.status === 409, `assinar de novo deve 409 (${signAgain.status})`);

    const sendEmail = await readJson(
      await fetch(`${base}/signatures/contracts/${contractId}/email`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({ signers: [{ name: 'Expira', email: 'expira@ext.local' }] }),
      }),
    );
    const expToken = tokenFromLink((sendEmail.body.requests as Record<string, unknown>[])[0].link as string);
    await prisma.signatureRequest.update({
      where: { token: expToken },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });

    const expireRun = await readJson(
      await fetch(`${base}/signatures/expire-overdue`, { method: 'POST', headers: auth }),
    );
    assert((expireRun.body.expired as number) >= 1, 'expire-overdue marca expiradas');

    const expiredView = await readJson(await fetch(`${base}/public/sign/${expToken}`));
    assert(expiredView.body.status === 'EXPIRADO', 'view público mostra EXPIRADO');

    const signExpired = await fetch(`${base}/public/sign/${expToken}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert(signExpired.status === 410, `assinar expirado deve 410 (${signExpired.status})`);

    const companyId = contract!.companyId;
    const multiContract = await prisma.contract.create({
      data: {
        companyId,
        title: 'Contrato Multi Assinatura',
        type: 'SERVICO',
        status: 'RASCUNHO',
        counterpartyName: 'Dupla Parte',
      },
    });

    const multiSend = await readJson(
      await fetch(`${base}/signatures/contracts/${multiContract.id}/email`, {
        method: 'POST',
        headers: { ...auth, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          signers: [
            { name: 'Parte A', email: 'a@ext.local' },
            { name: 'Parte B', email: 'b@ext.local' },
          ],
        }),
      }),
    );
    assert(multiSend.status === 201, `envio multi (${multiSend.status})`);
    const multiReqs = multiSend.body.requests as Record<string, unknown>[];
    assert(multiReqs.length === 2, 'duas solicitações para dois signatários');
    assert((multiReqs[0].attempts as Record<string, unknown>[])[0].link === multiReqs[0].link, 'tentativa registra o link tokenizado');
    const idA = multiReqs[0].id as string;
    const tokenB = tokenFromLink(multiReqs[1].link as string);

    await prisma.signatureRequest.update({
      where: { token: tokenFromLink(multiReqs[0].link as string) },
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    await fetch(`${base}/signatures/expire-overdue`, { method: 'POST', headers: auth });

    const signB = await readJson(
      await fetch(`${base}/public/sign/${tokenB}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
    );
    assert(
      signB.status === 200 && signB.body.contractSigned === false,
      'contrato NÃO conclui enquanto co-signatário está expirado',
    );
    const multiPartial = await prisma.contract.findUnique({ where: { id: multiContract.id } });
    assert(multiPartial!.status !== 'ASSINADO', 'contrato segue não assinado com solicitação expirada');

    const resendA = await readJson(
      await fetch(`${base}/signatures/${idA}/resend`, { method: 'POST', headers: auth }),
    );
    const signA = await readJson(
      await fetch(`${base}/public/sign/${tokenFromLink(resendA.body.link as string)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
    );
    assert(
      signA.status === 200 && signA.body.contractSigned === true,
      'contrato conclui somente após todos assinarem',
    );
    const multiFinal = await prisma.contract.findUnique({ where: { id: multiContract.id } });
    assert(multiFinal!.status === 'ASSINADO', 'contrato multi vai para ASSINADO ao final');

    console.log('SMOKE SIGNATURE: OK — todos os fluxos passaram.');
  } finally {
    server.close();
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
