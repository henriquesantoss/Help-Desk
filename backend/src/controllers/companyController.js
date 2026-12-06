import { parsePositiveId } from '../utils/parseId.js';
import {
  adminUpdateCompanySchema,
  registerCompanySchema,
  updateCompanySchema,
} from '../validators/schemas.js';

export function createCompanyController(companyService) {
  return {
    async getBySlug(req, res, next) {
      try {
        const empresa = await companyService.getPublicCompanyBySlug(req.params.slug);
        res.json({ empresa });
      } catch (error) {
        next(error);
      }
    },

    async getMine(req, res, next) {
      try {
        const empresa = await companyService.getMyCompany(req.user.empresa_id);
        res.json({ empresa });
      } catch (error) {
        next(error);
      }
    },

    async updateMine(req, res, next) {
      try {
        const data = updateCompanySchema.parse(req.body);
        const empresa = await companyService.updateMyCompany(req.user.empresa_id, data);
        res.json({ empresa });
      } catch (error) {
        next(error);
      }
    },

    async listAll(req, res, next) {
      try {
        const empresas = await companyService.listAllCompanies(req.query);
        res.json({ empresas });
      } catch (error) {
        next(error);
      }
    },

    async create(req, res, next) {
      try {
        const data = registerCompanySchema.parse(req.body);
        const result = await companyService.createCompanyWithAdmin(data);
        res.status(201).json(result);
      } catch (error) {
        next(error);
      }
    },

    async updateById(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID da empresa');
        const data = adminUpdateCompanySchema.parse(req.body);
        const empresa = await companyService.updateCompanyById(id, data);
        res.json({ empresa });
      } catch (error) {
        next(error);
      }
    },
  };
}
