import { db } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Order {
  id: string;
  user_id: string;
  order_number: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'mobile_money';
  subtotal: number;
  tax_amount: number;
  shipping_cost: number;
  discount_amount: number;
  total_amount: number;
  currency: string;
  shipping_address: string;
  billing_address: string;
  customer_notes?: string;
  admin_notes?: string;
  estimated_delivery_date?: Date;
  shipped_date?: Date;
  delivered_date?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  product_options?: string;
  created_at: Date;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
  customer_name: string;
  customer_email: string;
  customer_phone: string;
}

export interface OrderFilters {
  user_id?: string;
  status?: string;
  payment_status?: string;
  payment_method?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  limit?: number;
  offset?: number;
  sort_by?: 'created_at' | 'total_amount' | 'order_number';
  sort_order?: 'ASC' | 'DESC';
}

export interface CreateOrderData {
  user_id: string;
  items: Array<{
    product_id: string;
    quantity: number;
    unit_price: number;
    product_options?: string;
  }>;
  shipping_address: string;
  billing_address: string;
  payment_method: 'cash' | 'card' | 'bank_transfer' | 'mobile_money';
  customer_notes?: string;
  discount_amount?: number;
  shipping_cost?: number;
}

export class OrderModel {
  // Générer un numéro de commande unique
  static generateOrderNumber(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    return `ZS${year}${month}${day}${random}`;
  }

  // Créer une nouvelle commande
  static async create(orderData: CreateOrderData): Promise<string> {
    const connection = await db.getConnection();
    
    try {
      await connection.beginTransaction();

      // Calculer les totaux
      let subtotal = 0;
      const processedItems = [];

      for (const item of orderData.items) {
        // Vérifier la disponibilité du produit
        const [productRows] = await connection.query(
          'SELECT id, name, sku, price, stock_quantity, manage_stock FROM products WHERE id = ? AND is_active = 1',
          [item.product_id]
        ) as [RowDataPacket[], any];

        if (productRows.length === 0) {
          throw new Error(`Produit avec ID ${item.product_id} non trouvé`);
        }

        const product = productRows[0];

        // Vérifier le stock
        if (product.manage_stock && product.stock_quantity < item.quantity) {
          throw new Error(`Stock insuffisant pour le produit ${product.name}. Stock disponible: ${product.stock_quantity}`);
        }

        const itemTotal = item.unit_price * item.quantity;
        subtotal += itemTotal;

        processedItems.push({
          ...item,
          product_name: product.name,
          product_sku: product.sku,
          total_price: itemTotal
        });
      }

      // Calculer les totaux finaux
      const taxAmount = subtotal * 0.18; // 18% TVA (ajustable)
      const shippingCost = orderData.shipping_cost || 0;
      const discountAmount = orderData.discount_amount || 0;
      const totalAmount = subtotal + taxAmount + shippingCost - discountAmount;

      // Créer la commande
      const orderNumber = this.generateOrderNumber();
      
      const [orderResult] = await connection.query(
        `INSERT INTO orders (
          user_id, order_number, status, payment_status, payment_method,
          subtotal, tax_amount, shipping_cost, discount_amount, total_amount,
          currency, shipping_address, billing_address, customer_notes
        ) VALUES (?, ?, 'pending', 'pending', ?, ?, ?, ?, ?, ?, 'XOF', ?, ?, ?)`,
        [
          orderData.user_id, orderNumber, orderData.payment_method,
          subtotal, taxAmount, shippingCost, discountAmount, totalAmount,
          orderData.shipping_address, orderData.billing_address, orderData.customer_notes
        ]
      ) as [ResultSetHeader, any];

      const orderId = orderResult.insertId.toString();

      // Ajouter les articles de la commande
      for (const item of processedItems) {
        await connection.query(
          `INSERT INTO order_items (
            order_id, product_id, product_name, product_sku,
            quantity, unit_price, total_price, product_options
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            orderId, item.product_id, item.product_name, item.product_sku,
            item.quantity, item.unit_price, item.total_price, item.product_options
          ]
        );

        // Décrémenter le stock si géré
        await connection.query(
          `UPDATE products 
           SET stock_quantity = stock_quantity - ?,
               stock_status = CASE 
                 WHEN stock_quantity - ? <= 0 THEN 'out_of_stock'
                 ELSE stock_status
               END
           WHERE id = ? AND manage_stock = 1`,
          [item.quantity, item.quantity, item.product_id]
        );
      }

      await connection.commit();
      return orderId;

    } catch (error) {
      await connection.rollback();
      throw new Error(`Erreur lors de la création de la commande: ${error}`);
    } finally {
      connection.release();
    }
  }

  // Récupérer toutes les commandes avec filtres
  static async getAll(filters: OrderFilters = {}): Promise<OrderWithItems[]> {
    try {
      let query = `
        SELECT 
          o.*,
          CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, '')) as customer_name,
          u.email as customer_email,
          u.phone as customer_phone
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        WHERE 1=1
      `;
      const params: any[] = [];

      // Filtres
      if (filters.user_id) {
        query += ` AND o.user_id = ?`;
        params.push(filters.user_id);
      }

      if (filters.status) {
        query += ` AND o.status = ?`;
        params.push(filters.status);
      }

      if (filters.payment_status) {
        query += ` AND o.payment_status = ?`;
        params.push(filters.payment_status);
      }

      if (filters.payment_method) {
        query += ` AND o.payment_method = ?`;
        params.push(filters.payment_method);
      }

      if (filters.date_from) {
        query += ` AND DATE(o.created_at) >= ?`;
        params.push(filters.date_from);
      }

      if (filters.date_to) {
        query += ` AND DATE(o.created_at) <= ?`;
        params.push(filters.date_to);
      }

      if (filters.search) {
        query += ` AND (o.order_number LIKE ? OR CONCAT(u.first_name, ' ', u.last_name) LIKE ? OR u.email LIKE ?)`;
        const searchTerm = `%${filters.search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      // Tri
      const sortBy = filters.sort_by || 'created_at';
      const sortOrder = filters.sort_order || 'DESC';
      query += ` ORDER BY o.${sortBy} ${sortOrder}`;

      // Pagination
      if (filters.limit) {
        query += ` LIMIT ?`;
        params.push(filters.limit);
        
        if (filters.offset) {
          query += ` OFFSET ?`;
          params.push(filters.offset);
        }
      }

      const [orders] = await db.query(query, params) as [OrderWithItems[], any];

      // Récupérer les articles pour chaque commande
      for (const order of orders) {
        const [items] = await db.query(
          'SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at',
          [order.id]
        ) as [OrderItem[], any];
        order.items = items;
      }

      return orders;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération des commandes: ${error}`);
    }
  }

  // Récupérer une commande par ID
  static async getById(id: string): Promise<OrderWithItems | null> {
    try {
      const [orders] = await db.query(
        `SELECT 
          o.*,
          CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, '')) as customer_name,
          u.email as customer_email,
          u.phone as customer_phone
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        WHERE o.id = ?`,
        [id]
      ) as [OrderWithItems[], any];

      if (orders.length === 0) {
        return null;
      }

      const order = orders[0];

      // Récupérer les articles
      const [items] = await db.query(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at',
        [id]
      ) as [OrderItem[], any];

      order.items = items;
      return order;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération de la commande: ${error}`);
    }
  }

  // Récupérer une commande par numéro
  static async getByOrderNumber(orderNumber: string): Promise<OrderWithItems | null> {
    try {
      const [orders] = await db.query(
        `SELECT 
          o.*,
          CONCAT(COALESCE(u.first_name, ''), ' ', COALESCE(u.last_name, '')) as customer_name,
          u.email as customer_email,
          u.phone as customer_phone
        FROM orders o
        LEFT JOIN users u ON o.user_id = u.id
        WHERE o.order_number = ?`,
        [orderNumber]
      ) as [OrderWithItems[], any];

      if (orders.length === 0) {
        return null;
      }

      const order = orders[0];

      // Récupérer les articles
      const [items] = await db.query(
        'SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at',
        [order.id]
      ) as [OrderItem[], any];

      order.items = items;
      return order;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération de la commande par numéro: ${error}`);
    }
  }

  // Mettre à jour le statut d'une commande
  static async updateStatus(id: string, status: Order['status'], adminNotes?: string): Promise<boolean> {
    try {
      const updates: string[] = ['status = ?', 'updated_at = NOW()'];
      const params: any[] = [status];

      if (adminNotes) {
        updates.push('admin_notes = ?');
        params.push(adminNotes);
      }

      // Ajouter des dates spécifiques selon le statut
      if (status === 'shipped') {
        updates.push('shipped_date = NOW()');
      } else if (status === 'delivered') {
        updates.push('delivered_date = NOW()');
      }

      params.push(id);

      const [result] = await db.query(
        `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`,
        params
      ) as [ResultSetHeader, any];

      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la mise à jour du statut: ${error}`);
    }
  }

  // Mettre à jour le statut de paiement
  static async updatePaymentStatus(id: string, paymentStatus: Order['payment_status']): Promise<boolean> {
    try {
      const [result] = await db.query(
        'UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?',
        [paymentStatus, id]
      ) as [ResultSetHeader, any];

      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la mise à jour du statut de paiement: ${error}`);
    }
  }

  // Obtenir des statistiques de commandes
  static async getStats(): Promise<any> {
    try {
      const [stats] = await db.query(`
        SELECT 
          COUNT(*) as total_orders,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
          COUNT(CASE WHEN status = 'confirmed' THEN 1 END) as confirmed_orders,
          COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
          COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as paid_orders,
          SUM(total_amount) as total_revenue,
          AVG(total_amount) as average_order_value
        FROM orders
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      `) as [any[], any];

      return stats[0];
    } catch (error) {
      throw new Error(`Erreur lors de la récupération des statistiques: ${error}`);
    }
  }
}
