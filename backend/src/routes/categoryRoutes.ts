import { Router } from 'express';
import { CategoryController } from '../controllers/categoryController';

const router = Router();

// Routes publiques
router.get('/', CategoryController.getAllCategories);
router.get('/:id', CategoryController.getCategoryById);

// Routes admin (à protéger plus tard avec middleware d'authentification)
router.post('/', CategoryController.createCategory);

export default router;
