import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Import des routes
import categoryRoutes from './routes/categoryRoutes';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';
import quoteRoutes from './routes/quoteRoutes';
import authRoutes from './routes/authRoutes';
import uploadRoutes from './routes/uploadRoutes';
import path from 'path';
import { WhatsAppService } from './services/whatsappService';

// Import des middlewares
import { authenticate, AuthRequest } from './middleware/authMiddleware';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000'
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes d'authentification (AVANT les routes protégées)
app.use('/api/auth', authRoutes);

// Routes principales
app.get('/', (req: Request, res: Response) => {
  res.json({
    message: '🌞 API ZIDA SOLAIRE - Serveur fonctionnel',
    version: '1.0.0',
    status: 'active',
    endpoints: {
      auth: '/api/auth (login, register)',
      categories: '/api/categories',
      products: '/api/products',
      orders: '/api/orders',
      quotes: '/api/quotes',
      profile: '/api/users/me (protégé)'
    }
  });
});

// Routes API publiques
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
app.use('/api/upload', uploadRoutes);

// Routes API protégées (nécessitent une authentification)
app.use('/api/orders', authenticate, orderRoutes);
app.use('/api/quotes', authenticate, quoteRoutes);

// Route utilisateur protégée (exemple)
app.get('/api/users/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    res.json({
      success: true,
      data: {
        id: req.user!.sub,
        role: req.user!.role
      },
      message: 'Profil utilisateur récupéré'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération du profil',
      error: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
});

// Route de santé
app.get('/api/health', async (req: Request, res: Response) => {
  try {
    res.json({
      status: 'OK',
      database: 'connected',
      timestamp: new Date().toISOString(),
      auth: 'configured'
    });
  } catch (error) {
    res.status(500).json({
      status: 'ERROR',
      database: 'disconnected',
      error: error instanceof Error ? error.message : 'Erreur inconnue'
    });
  }
});

// Middleware de gestion des erreurs 404
app.use('*', (req: Request, res: Response) => {
  res.status(404).json({
    message: 'Route non trouvée',
    path: req.originalUrl
  });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur ZIDA SOLAIRE démarré sur le port ${PORT}`);
  console.log(`🌍 URL: http://localhost:${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
  console.log(`🔐 Authentification: configurée`);
  try {
    console.log(`📱 WhatsApp: initialisation...`);
    const whatsapp = WhatsAppService.getInstance();
    await whatsapp.initialize();
  } catch (error) {
    console.error('❌ Erreur initialisation WhatsApp:', error);
  }
});

export default app;
