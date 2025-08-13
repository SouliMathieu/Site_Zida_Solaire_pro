import { db } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export class CategoryModel {
  static async getAll(): Promise<Category[]> {
    try {
      const [rows] = await db.query<Category[] & RowDataPacket[]>(
        'SELECT * FROM categories WHERE is_active = 1 ORDER BY name'
      );
      return rows;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération des catégories: ${error}`);
    }
  }

  static async getById(id: string): Promise<Category | null> {
    try {
      const [rows] = await db.query<Category[] & RowDataPacket[]>(
        'SELECT * FROM categories WHERE id = ? AND is_active = 1',
        [id]
      );
      return rows.length > 0 ? rows[0] : null;
    } catch (error) {
      throw new Error(`Erreur lors de la récupération de la catégorie: ${error}`);
    }
  }

  static async create(categoryData: Omit<Category, 'id' | 'created_at' | 'updated_at'>): Promise<string> {
    try {
      const [result] = await db.query<ResultSetHeader>(
        'INSERT INTO categories (name, slug, description, icon, is_active) VALUES (?, ?, ?, ?, ?)',
        [categoryData.name, categoryData.slug, categoryData.description, categoryData.icon, categoryData.is_active]
      );
      return result.insertId.toString();
    } catch (error) {
      throw new Error(`Erreur lors de la création de la catégorie: ${error}`);
    }
  }
}
