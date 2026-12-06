import { parsePositiveId } from '../utils/parseId.js';
import { categorySchema } from '../validators/schemas.js';

export function createCategoryController(categoryService) {
  return {
    async list(req, res, next) {
      try {
        const onlyActive = req.query.ativas === 'true';
        const categorias = await categoryService.listCategories({
          onlyActive,
          empresaId: req.user.empresa_id,
        });
        res.json({ categorias });
      } catch (error) {
        next(error);
      }
    },

    async create(req, res, next) {
      try {
        const data = categorySchema.parse(req.body);
        const categoria = await categoryService.createCategory(data, req.user.empresa_id);
        res.status(201).json({ categoria });
      } catch (error) {
        next(error);
      }
    },

    async update(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID da categoria');
        const data = categorySchema.parse(req.body);
        const categoria = await categoryService.updateCategory(id, data, req.user.empresa_id);
        res.json({ categoria });
      } catch (error) {
        next(error);
      }
    },

    async toggleStatus(req, res, next) {
      try {
        const id = parsePositiveId(req.params.id, 'ID da categoria');
        const categoria = await categoryService.toggleCategoryStatus(id, req.user.empresa_id);
        res.json({ categoria });
      } catch (error) {
        next(error);
      }
    },
  };
}
