import { Request, Response } from 'express';
import { toCsv } from '../../lib/csv';
import {
  ContractsReportInput,
  CustosReportInput,
  ObrasReportInput,
  PurchaseOrdersReportInput,
} from './reports.schema';
import * as service from './reports.service';

type Report = { headers: string[]; rows: unknown[][]; items: Record<string, unknown>[] };

function send(res: Response, format: string | undefined, report: Report, filename: string) {
  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}.csv"`);
    res.send(toCsv(report.headers, report.rows));
    return;
  }
  res.json({ total: report.items.length, items: report.items });
}

export async function contractsController(req: Request, res: Response) {
  const filters = req.query as unknown as ContractsReportInput;
  const report = await service.contractsReport(req.companyId!, filters);
  send(res, filters.format, report, 'relatorio-contratos');
}

export async function obrasController(req: Request, res: Response) {
  const filters = req.query as unknown as ObrasReportInput;
  const report = await service.obrasReport(req.companyId!, filters);
  send(res, filters.format, report, 'relatorio-obras');
}

export async function custosController(req: Request, res: Response) {
  const filters = req.query as unknown as CustosReportInput;
  const report = await service.custosReport(req.companyId!, filters);
  send(res, filters.format, report, 'relatorio-custos');
}

export async function purchaseOrdersController(req: Request, res: Response) {
  const filters = req.query as unknown as PurchaseOrdersReportInput;
  const report = await service.purchaseOrdersReport(req.companyId!, filters);
  send(res, filters.format, report, 'relatorio-ordens-compra');
}
