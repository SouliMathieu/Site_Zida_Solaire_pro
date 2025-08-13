import { Request, Response } from 'express';
import { ProductModel, ProductFilters } from '../models/productModel';

export class ProductController {
  // GET /api/products - Récupérer tous les produits avec filtres
  static async getAllProducts(req: Request, res: Response) {
    try {
      const filters: ProductFilters = {
        category_id: req.query.category_id as string,
        brand: req.query.brand as string,
        min_price: req.query.min_price ? parseFloat(req.query.min_price as string) : undefined,
        max_price: req.query.max_price ? parseFloat(req.query.max_price as string) : undefined,
        is_featured: req.query.featured === 'true' ? true : req.query.featured === 'false' ? false : undefined,
        is_active: req.query.active === 'false' ? false : true, // Par défaut, produits actifs
        stock_status: req.query.stock_status as string,
        search: req.query.search as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        sort_by: req.query.sort_by as 'name' | 'price' | 'created_at',
        sort_order: req.query.sort_order as 'ASC' | 'DESC'
      };

      const products = await ProductModel.getAll(filters);
      
      res.json({
        success: true,
        data: products,
        count: products.length,
        message: 'Produits récupérés avec succès'
      });
    } catch (error) {
      console.error('Erreur getAllProducts:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des produits',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/products/featured - Récupérer les produits en vedette
  static async getFeaturedProducts(req: Request, res: Response) {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 8;
      const products = await ProductModel.getFeatured(limit);
      
      res.json({
        success: true,
        data: products,
        count: products.length,
        message: 'Produits en vedette récupérés avec succès'
      });
    } catch (error) {
      console.error('Erreur getFeaturedProducts:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des produits en vedette',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/products/search - Recherche de produits
  static async searchProducts(req: Request, res: Response) {
    try {
      const searchTerm = req.query.q as string;
      
      if (!searchTerm || searchTerm.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Le terme de recherche doit contenir au moins 2 caractères'
        });
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const products = await ProductModel.search(searchTerm.trim(), limit);
      
      res.json({
        success: true,
        data: products,
        count: products.length,
        message: `Résultats de recherche pour "${searchTerm}"`
      });
    } catch (error) {
      console.error('Erreur searchProducts:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la recherche de produits',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/products/:id - Récupérer un produit par ID
  static async getProductById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const product = await ProductModel.getById(id);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé'
        });
      }

      res.json({
        success: true,
        data: product,
        message: 'Produit récupéré avec succès'
      });
    } catch (error) {
      console.error('Erreur getProductById:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération du produit',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/products/slug/:slug - Récupérer un produit par slug
  static async getProductBySlug(req: Request, res: Response) {
    try {
      const { slug } = req.params;
      const product = await ProductModel.getBySlug(slug);
      
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé'
        });
      }

      res.json({
        success: true,
        data: product,
        message: 'Produit récupéré avec succès'
      });
    } catch (error) {
      console.error('Erreur getProductBySlug:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération du produit',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // POST /api/products - Créer un nouveau produit (Admin)
  static async createProduct(req: Request, res: Response) {
    try {
      const productData = req.body;
      
      // Validation des champs requis
      if (!productData.name || !productData.price || !productData.category_id) {
        return res.status(400).json({
          success: false,
          message: 'Les champs name, price et category_id sont requis'
        });
      }

      // Valeurs par défaut
      const productWithDefaults = {
        ...productData,
        sku: productData.sku || `SKU-${Date.now()}`,
        stock_quantity: productData.stock_quantity || 0,
        min_stock_alert: productData.min_stock_alert || 5,
        manage_stock: productData.manage_stock !== undefined ? productData.manage_stock : true,
        stock_status: productData.stock_status || 'in_stock',
        is_active: productData.is_active !== undefined ? productData.is_active : true,
        is_featured: productData.is_featured !== undefined ? productData.is_featured : false,
        warranty_period: productData.warranty_period || 12,
        installation_included: productData.installation_included !== undefined ? productData.installation_included : false
      };

      const productId = await ProductModel.create(productWithDefaults);
      
      res.status(201).json({
        success: true,
        data: { id: productId },
        message: 'Produit créé avec succès'
      });
    } catch (error) {
      console.error('Erreur createProduct:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la création du produit',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // PUT /api/products/:id - Mettre à jour un produit (Admin)
  static async updateProduct(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const productData = req.body;
      
      const updated = await ProductModel.update(id, productData);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé ou non modifié'
        });
      }

      res.json({
        success: true,
        message: 'Produit mis à jour avec succès'
      });
    } catch (error) {
      console.error('Erreur updateProduct:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du produit',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // DELETE /api/products/:id - Supprimer un produit (Admin)
  static async deleteProduct(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const deleted = await ProductModel.delete(id);
      
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé'
        });
      }

      res.json({
        success: true,
        message: 'Produit supprimé avec succès'
      });
    } catch (error) {
      console.error('Erreur deleteProduct:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la suppression du produit',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // PUT /api/products/:id/stock - Gérer le stock d'un produit (Admin)
  static async updateStock(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { quantity, operation } = req.body;
      
      if (!quantity || !operation || !['add', 'subtract', 'set'].includes(operation)) {
        return res.status(400).json({
          success: false,
          message: 'Les champs quantity et operation (add|subtract|set) sont requis'
        });
      }

      const updated = await ProductModel.updateStock(id, parseInt(quantity), operation);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Produit non trouvé'
        });
      }

      res.json({
        success: true,
        message: 'Stock mis à jour avec succès'
      });
    } catch (error) {
      console.error('Erreur updateStock:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du stock',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }
}
