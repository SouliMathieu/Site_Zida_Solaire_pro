import { Request, Response } from 'express';
import { QuoteModel, QuoteFilters, CreateQuoteData } from '../models/quoteModel';

export class QuoteController {
  // GET /api/quotes - Récupérer tous les devis
  static async getAllQuotes(req: Request, res: Response) {
    try {
      const filters: QuoteFilters = {
        customer_name: req.query.customer_name as string,
        customer_email: req.query.customer_email as string,
        project_type: req.query.project_type as string,
        status: req.query.status as string,
        urgency: req.query.urgency as string,
        budget_range: req.query.budget_range as string,
        date_from: req.query.date_from as string,
        date_to: req.query.date_to as string,
        search: req.query.search as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0,
        sort_by: req.query.sort_by as 'created_at' | 'estimated_amount' | 'quote_number',
        sort_order: req.query.sort_order as 'ASC' | 'DESC'
      };

      const quotes = await QuoteModel.getAll(filters);
      
      res.json({
        success: true,
        data: quotes,
        count: quotes.length,
        message: 'Devis récupérés avec succès'
      });
    } catch (error) {
      console.error('Erreur getAllQuotes:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des devis',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/quotes/:id - Récupérer un devis par ID
  static async getQuoteById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const quote = await QuoteModel.getById(id);
      
      if (!quote) {
        return res.status(404).json({
          success: false,
          message: 'Devis non trouvé'
        });
      }

      res.json({
        success: true,
        data: quote,
        message: 'Devis récupéré avec succès'
      });
    } catch (error) {
      console.error('Erreur getQuoteById:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération du devis',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/quotes/number/:quoteNumber - Récupérer un devis par numéro
  static async getQuoteByNumber(req: Request, res: Response) {
    try {
      const { quoteNumber } = req.params;
      const quote = await QuoteModel.getByQuoteNumber(quoteNumber);
      
      if (!quote) {
        return res.status(404).json({
          success: false,
          message: 'Devis non trouvé'
        });
      }

      res.json({
        success: true,
        data: quote,
        message: 'Devis récupéré avec succès'
      });
    } catch (error) {
      console.error('Erreur getQuoteByNumber:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération du devis',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // POST /api/quotes - Créer un nouveau devis
  static async createQuote(req: Request, res: Response) {
    try {
      const quoteData: CreateQuoteData = req.body;
      
      // Validation des champs requis
      if (!quoteData.customer_name || !quoteData.customer_email || !quoteData.project_address) {
        return res.status(400).json({
          success: false,
          message: 'customer_name, customer_email et project_address sont requis'
        });
      }

      const quoteId = await QuoteModel.create(quoteData);
      
      res.status(201).json({
        success: true,
        data: { id: quoteId },
        message: 'Devis créé avec succès'
      });
    } catch (error) {
      console.error('Erreur createQuote:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la création du devis',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // PUT /api/quotes/:id/status - Mettre à jour le statut d'un devis
  static async updateQuoteStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;
      
      if (!status) {
        return res.status(400).json({
          success: false,
          message: 'Le statut est requis'
        });
      }

      const updated = await QuoteModel.updateStatus(id, status, notes);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Devis non trouvé'
        });
      }

      res.json({
        success: true,
        message: 'Statut du devis mis à jour avec succès'
      });
    } catch (error) {
      console.error('Erreur updateQuoteStatus:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du statut',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // PUT /api/quotes/:id - Mettre à jour un devis
  static async updateQuote(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const quoteData = req.body;
      
      const updated = await QuoteModel.update(id, quoteData);
      
      if (!updated) {
        return res.status(404).json({
          success: false,
          message: 'Devis non trouvé ou non modifié'
        });
      }

      res.json({
        success: true,
        message: 'Devis mis à jour avec succès'
      });
    } catch (error) {
      console.error('Erreur updateQuote:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la mise à jour du devis',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // DELETE /api/quotes/:id - Supprimer un devis
  static async deleteQuote(req: Request, res: Response) {
    try {
      const { id } = req.params;
      
      const deleted = await QuoteModel.delete(id);
      
      if (!deleted) {
        return res.status(404).json({
          success: false,
          message: 'Devis non trouvé'
        });
      }

      res.json({
        success: true,
        message: 'Devis supprimé avec succès'
      });
    } catch (error) {
      console.error('Erreur deleteQuote:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la suppression du devis',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/quotes/stats - Obtenir les statistiques des devis
  static async getQuoteStats(req: Request, res: Response) {
    try {
      const stats = await QuoteModel.getStats();
      
      res.json({
        success: true,
        data: stats,
        message: 'Statistiques récupérées avec succès'
      });
    } catch (error) {
      console.error('Erreur getQuoteStats:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération des statistiques',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }

  // GET /api/quotes/search - Recherche de devis
  static async searchQuotes(req: Request, res: Response) {
    try {
      const searchTerm = req.query.q as string;
      
      if (!searchTerm || searchTerm.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Le terme de recherche doit contenir au moins 2 caractères'
        });
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 20;
      const quotes = await QuoteModel.search(searchTerm.trim(), limit);
      
      res.json({
        success: true,
        data: quotes,
        count: quotes.length,
        message: `Résultats de recherche pour "${searchTerm}"`
      });
    } catch (error) {
      console.error('Erreur searchQuotes:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la recherche de devis',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }
}
