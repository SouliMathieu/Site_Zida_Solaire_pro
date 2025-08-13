import { db } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import bcrypt from 'bcryptjs';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string;
  role: 'admin' | 'customer';
  is_active: boolean;
  email_verified: boolean;
  created_at: Date;
  updated_at: Date;
}

export class UserModel {
  static async findByEmail(email: string): Promise<User | null> {
    const [rows] = await db.query<User[] & RowDataPacket[]>(
      'SELECT * FROM users WHERE email = ? AND is_active = 1',
      [email]
    );
    return rows.length ? rows[0] : null;
  }

  static async findById(id: string): Promise<User | null> {
    const [rows] = await db.query<User[] & RowDataPacket[]>(
      'SELECT * FROM users WHERE id = ? AND is_active = 1',
      [id]
    );
    return rows.length ? rows[0] : null;
  }

  static async create(data: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    phone?: string;
    role?: 'admin' | 'customer';
  }): Promise<string> {
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(data.password, salt);

    const [result] = await db.query<ResultSetHeader>(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, role) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [data.email, hash, data.first_name, data.last_name, data.phone, data.role || 'customer']
    );
    return result.insertId.toString();
  }

  static async verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
