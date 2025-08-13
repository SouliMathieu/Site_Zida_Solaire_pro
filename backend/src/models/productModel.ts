import { db } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  short_description: string;
  category_id: string;
  brand?: string;
  sku: string;
  price: number;
  cost_price?: number;
  sale_price?: number;
  stock_quantity: number;
  min_stock_alert: number;
  manage_stock: boolean;
  stock_status: 'in_stock' | 'out_of_stock' | 'on_backorder';
  specifications?: string;
  images?: string;
  image_url?: string;
  gallery_images?: string;
  is_active: boolean;
  is_featured: boolean;
  weight?: number;
  dimensions?: string;
  dimensions_length?: number;
  dimensions_width?: number;
  dimensions_height?: number;
  warranty_period: number;
  installation_included: boolean;
  technical_specs?: string;
  meta_title?: string;
  meta_description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface ProductWithCategory extends Product {
  category_name: string;
  category_slug: string;
}

export interface ProductFilters {
  category_id?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  is_featured?: boolean;  // ✅ Changer featured en is_featured
  featured?: boolean;     // ✅ Garder aussi featured pour compatibilité
  is_active?: boolean;
  stock_status?: string;
  search?: string;
  limit?: number;
  offset?: number;
  sort_by?: 'name' | 'price' | 'created_at';
  sort_order?: 'ASC' | 'DESC';
}

export class ProductModel {
  // Récupérer tous les produits avec filtres
  static async getAll(filters: ProductFilters = {}): Promise<ProductWithCategory[]> {
    try {
      let query = `
        SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE 1=1
      `;
      const params: any[] = [];

      // Filtres dynamiques
      if (filters.category_id) {
        query += ` AND p.category_id = ?`;
        params.push(filters.category_id);
      }

      if (filters.brand) {
        query += ` AND p.brand = ?`;
        params.push(filters.brand);
      }

      if (filters.min_price) {
        query += ` AND p.price >= ?`;
        params.push(filters.min_price);
      }

      if (filters.max_price) {
        query += ` AND p.price <= ?`;
        params.push(filters.max_price);
      }

      if (filters.is_featured !== undefined) {
        query += ` AND p.is_featured = ?`;
        params.push(filters.is_featured);
      }

      if (filters.is_active !== undefined) {
        query += ` AND p.is_active = ?`;
        params.push(filters.is_active);
      } else {
        query += ` AND p.is_active = 1`; // Par défaut, uniquement les produits actifs
      }

      if (filters.stock_status) {
        query += ` AND p.stock_status = ?`;
        params.push(filters.stock_status);
      }

      if (filters.search) {
        query += ` AND (p.name LIKE ? OR p.description LIKE ? OR p.sku LIKE ? OR p.brand LIKE ?)`;
        const searchTerm = `%${filters.search}%`;
        params.push(searchTerm, searchTerm, searchTerm, searchTerm);
      }

      // Tri
      const sortBy = filters.sort_by || 'created_at';
      const sortOrder = filters.sort_order || 'DESC';
      query += ` ORDER BY p.${sortBy} ${sortOrder}`;

      // Pagination
      if (filters.limit) {
        query += ` LIMIT ?`;
        params.push(filters.limit);
        
        if (filters.offset) {
          query += ` OFFSET ?`;
          params.push(filters.offset);
        }
      }

      const [rows] = await db.query<ProductWithCategory[] & RowDataPacket[]>(query, params);
      return rows;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération des produits: ${error}`);
    }
  }

  // Récupérer un produit par ID
  static async getById(id: string): Promise<ProductWithCategory | null> {
    try {
      const [rows] = await db.query<ProductWithCategory[] & RowDataPacket[]>(
        `SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.id = ? AND p.is_active = 1`,
        [id]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération du produit: ${error}`);
    }
  }

  // Récupérer un produit par slug
  static async getBySlug(slug: string): Promise<ProductWithCategory | null> {
    try {
      const [rows] = await db.query<ProductWithCategory[] & RowDataPacket[]>(
        `SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.slug = ? AND p.is_active = 1`,
        [slug]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération du produit par slug: ${error}`);
    }
  }

  // Créer un nouveau produit
  static async create(productData: Omit<Product, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
    try {
      const [result] = await db.query<ResultSetHeader>(
        `INSERT INTO products (
          name, slug, description, short_description, category_id, brand, sku, 
          price, cost_price, sale_price, stock_quantity, min_stock_alert, 
          manage_stock, stock_status, specifications, images, image_url, 
          gallery_images, is_active, is_featured, weight, dimensions, 
          dimensions_length, dimensions_width, dimensions_height, warranty_period,
          installation_included, technical_specs, meta_title, meta_description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productData.name, productData.slug, productData.description,
          productData.short_description, productData.category_id, productData.brand,
          productData.sku, productData.price, productData.cost_price, productData.sale_price,
          productData.stock_quantity, productData.min_stock_alert, productData.manage_stock,
          productData.stock_status, productData.specifications, productData.images,
          productData.image_url, productData.gallery_images, productData.is_active,
          productData.is_featured, productData.weight, productData.dimensions,
          productData.dimensions_length, productData.dimensions_width,
          productData.dimensions_height, productData.warranty_period,
          productData.installation_included, productData.technical_specs,
          productData.meta_title, productData.meta_description
        ]
      );
      return result.insertId.toString();
    } catch (error) {
      throw new Error(`Erreur lors de la création du produit: ${error}`);
    }
  }

  // Récupérer les produits en vedette
  static async getFeatured(limit: number = 8): Promise<ProductWithCategory[]> {
    try {
      const [rows] = await db.query<ProductWithCategory[] & RowDataPacket[]>(
        `SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.is_featured = 1 AND p.is_active = 1 AND p.stock_quantity > 0
        ORDER BY p.created_at DESC
        LIMIT ?`,
        [limit]
      );
      return rows;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération des produits en vedette: ${error}`);
    }
  }

  // Gérer le stock
  static async updateStock(id: string, quantity: number, operation: 'add' | 'subtract' | 'set'): Promise<boolean> {
    try {
      let query = '';
      switch (operation) {
        case 'add':
          query = `UPDATE products SET stock_quantity = stock_quantity + ?, updated_at = NOW() WHERE id = ?`;
          break;
        case 'subtract':
          query = `UPDATE products SET stock_quantity = GREATEST(0, stock_quantity - ?), updated_at = NOW() WHERE id = ?`;
          break;
        case 'set':
          query = `UPDATE products SET stock_quantity = ?, updated_at = NOW() WHERE id = ?`;
          break;
      }

      const [result] = await db.query<ResultSetHeader>(query, [quantity, id]);
      
      // Mettre à jour le statut du stock
      await db.query(
        `UPDATE products SET 
          stock_status = CASE 
            WHEN stock_quantity > 0 THEN 'in_stock'
            ELSE 'out_of_stock'
          END
        WHERE id = ?`,
        [id]
      );

      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la mise à jour du stock: ${error}`);
    }
  }

  // Recherche de produits
  static async search(searchTerm: string, limit: number = 20): Promise<ProductWithCategory[]> {
    try {
      const [rows] = await db.query<ProductWithCategory[] & RowDataPacket[]>(
        `SELECT 
          p.*,
          c.name as category_name,
          c.slug as category_slug
        FROM products p
        LEFT JOIN categories c ON p.category_id = c.id
        WHERE p.is_active = 1 
        AND (
          p.name LIKE ?
          OR p.description LIKE ?
          OR p.sku LIKE ?
          OR p.brand LIKE ?
        )
        ORDER BY p.name ASC
        LIMIT ?`,
        [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, limit]
      );
      return rows;
    } catch (error) {
      throw new Error(`Erreur lors de la recherche de produits: ${error}`);
    }
  }
    // Mettre à jour un produit
  static async update(id: string, productData: Partial<Product>): Promise<boolean> {
    try {
      const fields = [];
      const values = [];

      // Construire dynamiquement la requête UPDATE
      Object.keys(productData).forEach(key => {
        if (productData[key as keyof Product] !== undefined && key !== 'id' && key !== 'created_at') {
          fields.push(`${key} = ?`);
          values.push(productData[key as keyof Product]);
        }
      });

      if (fields.length === 0) {
        return false;
      }

      // Ajouter updated_at
      fields.push('updated_at = NOW()');
      values.push(id);

      const query = `UPDATE products SET ${fields.join(', ')} WHERE id = ?`;
      const [result] = await db.query<ResultSetHeader>(query, values);
      
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la mise à jour du produit: ${error}`);
    }
  }

  // Supprimer un produit (soft delete)
  static async delete(id: string): Promise<boolean> {
    try {
      const [result] = await db.query<ResultSetHeader>(
        `UPDATE products SET is_active = 0, updated_at = NOW() WHERE id = ?`,
        [id]
      );
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la suppression du produit: ${error}`);
    }
  }
// Méthode pour mettre à jour les images d'un produit
static async updateImages(productId: string, imageUrls: string[]): Promise<boolean> {
  try {
    const [result] = await db.query(
      'UPDATE products SET image_url = ?, gallery_images = ?, updated_at = NOW() WHERE id = ?',
      [imageUrls[0] || null, JSON.stringify(imageUrls), productId]
    ) as [ResultSetHeader, any];
    
    return result.affectedRows > 0;
  } catch (error) {
    throw new Error(`Erreur lors de la mise à jour des images: ${error}`);
  }
}

}
