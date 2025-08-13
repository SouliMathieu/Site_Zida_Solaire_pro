import { db } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Quote {
  id: string;
  quote_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  project_type: string;
  estimated_consumption: number;
  project_address: string;
  budget_range: string;
  urgency: string;
  status: string;
  estimated_amount: number;
  notes?: string;
  attachments?: string;
  created_at: Date;
  updated_at: Date;
}

export interface QuoteFilters {
  customer_name?: string;
  customer_email?: string;
  project_type?: string;
  status?: string;
  urgency?: string;
  budget_range?: string;
  date_from?: string;
  date_to?: string;
  search?: string;
  limit?: number;
  offset?: number;
  sort_by?: 'created_at' | 'estimated_amount' | 'quote_number';
  sort_order?: 'ASC' | 'DESC';
}

export interface CreateQuoteData {
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  project_type: string;
  estimated_consumption: number;
  project_address: string;
  budget_range: string;
  urgency: string;
  estimated_amount: number;
  notes?: string;
  attachments?: string;
}

export class QuoteModel {
  // Générer un numéro de devis unique
  static generateQuoteNumber(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.floor(Math.random() * 9999).toString().padStart(4, '0');
    return `DV${year}${month}${day}${random}`;
  }

  // Créer un nouveau devis
  static async create(quoteData: CreateQuoteData): Promise<string> {
    try {
      const quoteNumber = this.generateQuoteNumber();
      
      const [result] = await db.query(
        `INSERT INTO quotes (
          quote_number, customer_name, customer_email, customer_phone,
          project_type, estimated_consumption, project_address, budget_range,
          urgency, status, estimated_amount, notes, attachments
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)`,
        [
          quoteNumber, quoteData.customer_name, quoteData.customer_email,
          quoteData.customer_phone, quoteData.project_type, quoteData.estimated_consumption,
          quoteData.project_address, quoteData.budget_range, quoteData.urgency,
          quoteData.estimated_amount, quoteData.notes, quoteData.attachments
        ]
      ) as [ResultSetHeader, any];

      return result.insertId.toString();
    } catch (error) {
      throw new Error(`Erreur lors de la création du devis: ${error}`);
    }
  }

  // Récupérer tous les devis avec filtres
  static async getAll(filters: QuoteFilters = {}): Promise<Quote[]> {
    try {
      let query = `SELECT * FROM quotes WHERE 1=1`;
      const params: any[] = [];

      // Filtres
      if (filters.customer_name) {
        query += ` AND customer_name LIKE ?`;
        params.push(`%${filters.customer_name}%`);
      }

      if (filters.customer_email) {
        query += ` AND customer_email LIKE ?`;
        params.push(`%${filters.customer_email}%`);
      }

      if (filters.project_type) {
        query += ` AND project_type = ?`;
        params.push(filters.project_type);
      }

      if (filters.status) {
        query += ` AND status = ?`;
        params.push(filters.status);
      }

      if (filters.urgency) {
        query += ` AND urgency = ?`;
        params.push(filters.urgency);
      }

      if (filters.budget_range) {
        query += ` AND budget_range = ?`;
        params.push(filters.budget_range);
      }

      if (filters.date_from) {
        query += ` AND DATE(created_at) >= ?`;
        params.push(filters.date_from);
      }

      if (filters.date_to) {
        query += ` AND DATE(created_at) <= ?`;
        params.push(filters.date_to);
      }

      if (filters.search) {
        query += ` AND (quote_number LIKE ? OR customer_name LIKE ? OR customer_email LIKE ? OR project_address LIKE ?)`;
        const searchTerm = `%${filters.search}%`;
        params.push(searchTerm, searchTerm, searchTerm, searchTerm);
      }

      // Tri
      const sortBy = filters.sort_by || 'created_at';
      const sortOrder = filters.sort_order || 'DESC';
      query += ` ORDER BY ${sortBy} ${sortOrder}`;

      // Pagination
      if (filters.limit) {
        query += ` LIMIT ?`;
        params.push(filters.limit);
        
        if (filters.offset) {
          query += ` OFFSET ?`;
          params.push(filters.offset);
        }
      }

      const [quotes] = await db.query(query, params) as [Quote[], any];
      return quotes;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération des devis: ${error}`);
    }
  }

  // Récupérer un devis par ID
  static async getById(id: string): Promise<Quote | null> {
    try {
      const [quotes] = await db.query(
        'SELECT * FROM quotes WHERE id = ?',
        [id]
      ) as [Quote[], any];

      return quotes.length > 0 ? quotes[0] : null;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération du devis: ${error}`);
    }
  }

  // Récupérer un devis par numéro
  static async getByQuoteNumber(quoteNumber: string): Promise<Quote | null> {
    try {
      const [quotes] = await db.query(
        'SELECT * FROM quotes WHERE quote_number = ?',
        [quoteNumber]
      ) as [Quote[], any];

      return quotes.length > 0 ? quotes[0] : null;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération du devis par numéro: ${error}`);
    }
  }

  // Mettre à jour le statut d'un devis
  static async updateStatus(id: string, status: string, notes?: string): Promise<boolean> {
    try {
      const updates: string[] = ['status = ?', 'updated_at = NOW()'];
      const params: any[] = [status];

      if (notes) {
        updates.push('notes = ?');
        params.push(notes);
      }

      params.push(id);

      const [result] = await db.query(
        `UPDATE quotes SET ${updates.join(', ')} WHERE id = ?`,
        params
      ) as [ResultSetHeader, any];

      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la mise à jour du statut: ${error}`);
    }
  }

  // Mettre à jour un devis
  static async update(id: string, quoteData: Partial<Quote>): Promise<boolean> {
    try {
      const fields = [];
      const values = [];

      // Construire dynamiquement la requête UPDATE
      Object.keys(quoteData).forEach(key => {
        if (quoteData[key as keyof Quote] !== undefined && key !== 'id' && key !== 'created_at') {
          fields.push(`${key} = ?`);
          values.push(quoteData[key as keyof Quote]);
        }
      });

      if (fields.length === 0) {
        return false;
      }

      // Ajouter updated_at
      fields.push('updated_at = NOW()');
      values.push(id);

      const query = `UPDATE quotes SET ${fields.join(', ')} WHERE id = ?`;
      const [result] = await db.query(query, values) as [ResultSetHeader, any];
      
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la mise à jour du devis: ${error}`);
    }
  }

  // Supprimer un devis
  static async delete(id: string): Promise<boolean> {
    try {
      const [result] = await db.query(
        'DELETE FROM quotes WHERE id = ?',
        [id]
      ) as [ResultSetHeader, any];
      return result.affectedRows > 0;
    } catch (error) {
      throw new Error(`Erreur lors de la suppression du devis: ${error}`);
    }
  }

  // Obtenir des statistiques de devis
  static async getStats(): Promise<any> {
    try {
      const [stats] = await db.query(`
        SELECT 
          COUNT(*) as total_quotes,
          COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_quotes,
          COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent_quotes,
          COUNT(CASE WHEN status = 'accepted' THEN 1 END) as accepted_quotes,
          COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_quotes,
          SUM(estimated_amount) as total_quote_value,
          AVG(estimated_amount) as average_quote_value
        FROM quotes
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      `) as [any[], any];

      return stats[0];
    } catch (error) {
      throw new Error(`Erreur lors de la récupération des statistiques: ${error}`);
    }
  }

  // Recherche de devis
  static async search(searchTerm: string, limit: number = 20): Promise<Quote[]> {
    try {
      const [quotes] = await db.query(
        `SELECT * FROM quotes 
         WHERE quote_number LIKE ? 
         OR customer_name LIKE ? 
         OR customer_email LIKE ? 
         OR project_address LIKE ?
         ORDER BY created_at DESC
         LIMIT ?`,
        [`%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, `%${searchTerm}%`, limit]
      ) as [Quote[], any];
      return quotes;
    } catch (error) {
      throw new Error(`Erreur lors de la recherche de devis: ${error}`);
    }
  }
}
