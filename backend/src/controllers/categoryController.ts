import { Request, Response } from 'express';
import { CategoryModel } from '../models/categoryModel';

export class CategoryController {
  // GET /api/categories - Récupérer toutes les catégories
  static async getAllCategories(req: Request, res: Response) {
    try {
      const categories = await CategoryModel.getAll();
      res.json({
        success: true,
        data: categories,
        message: 'Catégories récupérées avec succès'
      });
    } catch (error) {
      console.error('Erreur getAllCategories:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des catégories',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/categories/:id - Récupérer une catégorie par ID
  static async getCategoryById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const category = await CategoryModel.getById(id);
      
      if (!category) {
        return res.status(404).json({
          success: false,
          message: 'Catégorie non trouvée'
        });
      }

      res.json({
        success: true,
        data: category,
        message: 'Catégorie récupérée avec succès'
      });
    } catch (error) {
      console.error('Erreur getCategoryById:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération de la catégorie',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // POST /api/categories - Créer une nouvelle catégorie (Admin)
  static async createCategory(req: Request, res: Response) {
    try {
      const categoryData = req.body;
      const categoryId = await CategoryModel.create(categoryData);
      
      res.status(201).json({
        success: true,
        data: { id: categoryId },
        message: 'Catégorie créée avec succès'
      });
    } catch (error) {
      console.error('Erreur createCategory:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la création de la catégorie',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }
}
