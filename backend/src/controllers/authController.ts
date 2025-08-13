import { Request, Response } from 'express';
import jwt, { Secret } from 'jsonwebtoken';
import { UserModel } from '../models/userModel';
import { jwtConfig } from '../config/auth';
import { WhatsAppService } from '../services/whatsappService';

export class AuthController {
  // POST /api/auth/register
  static async register(req: Request, res: Response) {
    try {
      const { email, password, first_name, last_name, phone } = req.body;
      
      if (!email || !password || !first_name || !last_name) {
        return res.status(400).json({ 
          success: false, 
          message: 'Champs manquants: email, password, first_name et last_name sont requis' 
        });
      }

      const existing = await UserModel.findByEmail(email);
      if (existing) {
        return res.status(409).json({ 
          success: false, 
          message: 'Email déjà utilisé' 
        });
      }

      const userId = await UserModel.create({ 
        email, 
        password, 
        first_name, 
        last_name, 
        phone 
      });

      // Envoi du message de bienvenue WhatsApp si numéro fourni
      if (phone) {
        try {
          const whatsapp = WhatsAppService.getInstance();
          if (whatsapp.isWhatsAppConnected()) {
            const cleanPhone = phone.replace(/\D/g, '');
            await whatsapp.sendWelcomeMessage(cleanPhone, first_name);
          } else {
            console.log('WhatsApp non connecté, message de bienvenue non envoyé');
          }
        } catch (whatsappError) {
          console.error('Erreur envoi WhatsApp:', whatsappError);
          // Ne pas faire échouer l'inscription pour un problème WhatsApp
        }
      }
      
      return res.status(201).json({ 
        success: true, 
        data: { id: userId }, 
        message: 'Inscription réussie' 
      });
    } catch (error) {
      console.error('Erreur register:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur', 
        error: error instanceof Error ? error.message : 'Erreur inconnue' 
      });
    }
  }

  // POST /api/auth/login
  static async login(req: Request, res: Response) {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ 
          success: false, 
          message: 'Email et mot de passe requis' 
        });
      }

      const user = await UserModel.findByEmail(email);
      if (!user) {
        return res.status(401).json({ 
          success: false, 
          message: 'Identifiants invalides' 
        });
      }

      const valid = await UserModel.verifyPassword(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ 
          success: false, 
          message: 'Identifiants invalides' 
        });
      }

      // Payload du token
      const payload = { 
        sub: user.id, 
        role: user.role,
        email: user.email 
      };

      // Secret JWT
      const secret = jwtConfig.secret as Secret;

      // Générer les tokens
      const token = jwt.sign(payload, secret, { 
        expiresIn: jwtConfig.expiresIn 
      });
      
      const refreshToken = jwt.sign(payload, secret, { 
        expiresIn: jwtConfig.refreshExpiresIn 
      });

      return res.json({ 
        success: true, 
        data: { 
          token, 
          refreshToken,
          user: {
            id: user.id,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            role: user.role
          }
        }, 
        message: 'Authentification réussie' 
      });
    } catch (error) {
      console.error('Erreur login:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Erreur serveur', 
        error: error instanceof Error ? error.message : 'Erreur inconnue' 
      });
    }
  }
}
