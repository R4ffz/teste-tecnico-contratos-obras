import { Request, Response } from 'express';
import * as companiesService from './companies.service';

export async function getCompanyController(req: Request, res: Response) {
  const company = await companiesService.getCompany(req.companyId!);
  res.json({ company });
}

export async function updateCompanyController(req: Request, res: Response) {
  const company = await companiesService.updateCompany(req.companyId!, req.user!.id, req.body);
  res.json({ company });
}
