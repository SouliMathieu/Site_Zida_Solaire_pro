import { Router } from 'express';
import { OrderController } from '../controllers/orderController';

const router = Router();

// Routes publiques/client
router.get('/', OrderController.getAllOrders);
router.get('/stats', OrderController.getOrderStats);
router.get('/number/:orderNumber', OrderController.getOrderByNumber);
router.get('/:id', OrderController.getOrderById);
router.post('/', OrderController.createOrder);

// Routes admin (à protéger plus tard avec middleware d'authentification)
router.put('/:id/status', OrderController.updateOrderStatus);
router.put('/:id/payment', OrderController.updatePaymentStatus);

export default router;
