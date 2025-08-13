import { Router } from 'express';
import { upload, processImage } from '../middleware/uploadMiddleware';
import { authenticate, authorizeRole } from '../middleware/authMiddleware';

const router = Router();

// Route pour uploader des images de produits (Admin seulement)
router.post('/products', 
  authenticate, 
  authorizeRole('admin'), 
  upload.array('images', 5),
  processImage,
  (req: any, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Aucune image fournie'
        });
      }

      const imageUrls = req.files.map((file: any) => ({
        filename: file.filename,
        path: file.path.replace(/\\/g, '/'),
        url: `/uploads/products/${file.filename}`,
        size: file.size
      }));

      res.json({
        success: true,
        data: {
          images: imageUrls,
          count: imageUrls.length
        },
        message: 'Images uploadées et optimisées avec succès'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Erreur lors de l\'upload',
        error: error instanceof Error ? error.message : 'Erreur inconnue'
      });
    }
  }
);

export default router;
