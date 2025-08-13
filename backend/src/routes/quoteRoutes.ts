import { Router } from 'express';
import { QuoteController } from '../controllers/quoteController';

const router = Router();

// Routes publiques/client
router.get('/', QuoteController.getAllQuotes);
router.get('/stats', QuoteController.getQuoteStats);
router.get('/search', QuoteController.searchQuotes);
router.get('/number/:quoteNumber', QuoteController.getQuoteByNumber);
router.get('/:id', QuoteController.getQuoteById);
router.post('/', QuoteController.createQuote);

// Routes admin (à protéger plus tard avec middleware d'authentification)
router.put('/:id', QuoteController.updateQuote);
router.put('/:id/status', QuoteController.updateQuoteStatus);
router.delete('/:id', QuoteController.deleteQuote);

export default router;
