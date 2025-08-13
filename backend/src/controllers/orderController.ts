import { Request, Response } from 'express';
import { OrderModel, OrderFilters, CreateOrderData } from '../models/orderModel';

export class OrderController {
  // GET /api/orders - Récupérer toutes les commandes
  static async getAllOrders(req: Request, res: Response) {
    try {
      const filters: OrderFilters = {
        user_id: req.query.user_id as string,
        status: req.query.status as string,
        payment_status: req.query.payment_status as string,
        payment_method: req.query.payment_method as string,
        date_from: req.query.date_from as string,
        date_to: req.query.date_to as string,
        search: req.query.search as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        sort_by: req.query.sort_by as 'created_at' | 'total_amount' | 'order_number',
        sort_order: req.query.sort_order as 'ASC' | 'DESC'
      };

      const orders = await OrderModel.getAll(filters);
      
      res.json({
        success: true,
        data: orders,
        count: orders.length,
        message: 'Commandes récupérées avec succès'
      });
    } catch (error) {
      console.error('Erreur getAllOrders:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des commandes',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/orders/:id - Récupérer une commande par ID
  static async getOrderById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const order = await OrderModel.getById(id);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Commande non trouvée'
        });
      }

      res.json({
        success: true,
        data: order,
        message: 'Commande récupérée avec succès'
      });
    } catch (error) {
      console.error('Erreur getOrderById:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération de la commande',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/orders/number/:orderNumber - Récupérer une commande par numéro
  static async getOrderByNumber(req: Request, res: Response) {
    try {
      const { orderNumber } = req.params;
      const order = await OrderModel.getByOrderNumber(orderNumber);
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Commande non trouvée'
        });
      }

      res.json({
        success: true,
        data: order,
        message: 'Commande récupérée avec succès'
      });
    } catch (error) {
      console.error('Erreur getOrderByNumber:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération de la commande',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // POST /api/orders - Créer une nouvelle commande
  static async createOrder(req: Request, res: Response) {
    try {
      const orderData: CreateOrderData = req.body;
      
      // Validation des champs requis
      if (!orderData.user_id || !orderData.items || orderData.items.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'user_id et items sont requis'
        });
      }

      if (!orderData.shipping_address || !orderData.billing_address) {
        return res.status(400).json({
          success: false,
          message: 'Les adresses de livraison et de facturation sont requises'
        });
      }

      const orderId = await OrderModel.create(orderData);
      const whatsapp = WhatsAppService.getInstance();await whatsapp.sendOrderConfirmation(user.phone, orderNumber, totalAmount);
      res.status(201).json({
        success: true,
        data: { id: orderId },
        message: 'Commande créée avec succès'
      });
    } catch (error) {
      console.error('Erreur createOrder:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la création de la commande',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // PUT /api/orders/:id/status - Mettre à jour le statut d'une commande
  static async updateOrderStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, admin_notes } = req.body;
      
      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'Le statut est requis'
        });
      }

      const validStatuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Statut invalide'
        });
      }

      const updated = await OrderModel.updateStatus(id, status, admin_notes);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Commande non trouvée'
        });
      }

      res.json({
        success: true,
        message: 'Statut de la commande mis à jour avec succès'
      });
    } catch (error) {
      console.error('Erreur updateOrderStatus:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du statut',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // PUT /api/orders/:id/payment - Mettre à jour le statut de paiement
  static async updatePaymentStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { payment_status } = req.body;
      
      if (!payment_status) {
        return res.status(400).json({
          success: false,
          message: 'Le statut de paiement est requis'
        });
      }

      const validPaymentStatuses = ['pending', 'paid', 'failed', 'refunded'];
      if (!validPaymentStatuses.includes(payment_status)) {
        return res.status(400).json({
          success: false,
          message: 'Statut de paiement invalide'
        });
      }

      const updated = await OrderModel.updatePaymentStatus(id, payment_status);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Commande non trouvée'
        });
      }

      res.json({
        success: true,
        message: 'Statut de paiement mis à jour avec succès'
      });
    } catch (error) {
      console.error('Erreur updatePaymentStatus:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du statut de paiement',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/orders/stats - Obtenir les statistiques des commandes
  static async getOrderStats(req: Request, res: Response) {
    try {
      const stats = await OrderModel.getStats();
      
      res.json({
        success: true,
        data: stats,
        message: 'Statistiques récupérées avec succès'
      });
    } catch (error) {
      console.error('Erreur getOrderStats:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des statistiques',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }
}
