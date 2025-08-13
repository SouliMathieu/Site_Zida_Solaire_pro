import { Router } from 'express';
import { ProductController } from '../controllers/productController';

const router = Router();

// Routes publiques
router.get('/', ProductController.getAllProducts);
router.get('/featured', ProductController.getFeaturedProducts);
router.get('/search', ProductController.searchProducts);
router.get('/slug/:slug', ProductController.getProductBySlug);
router.get('/:id', ProductController.getProductById);

// Routes admin (à protéger plus tard avec middleware d'authentification)
router.post('/', ProductController.createProduct);
router.put('/:id', ProductController.updateProduct);
router.put('/:id/stock', ProductController.updateStock);
router.delete('/:id', ProductController.deleteProduct);

export default router;
