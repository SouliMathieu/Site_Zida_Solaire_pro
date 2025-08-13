import makeWASocket, { 
  DisconnectReason, 
  useMultiFileAuthState,
  WASocket 
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import QRCode from 'qrcode-terminal';

// Types d'interface pour éviter les erreurs
interface ConnectionUpdate {
  connection?: 'close' | 'open' | 'connecting';
  lastDisconnect?: {
    error: Boom;
    date: Date;
  };
  qr?: string;
}

export class WhatsAppService {
  private static instance: WhatsAppService;
  private sock: WASocket | null = null;
  private isConnected = false;

  private constructor() {}

  static getInstance(): WhatsAppService {
    if (!WhatsAppService.instance) {
      WhatsAppService.instance = new WhatsAppService();
    }
    return WhatsAppService.instance;
  }

  async initialize() {
    try {
      const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
      
      this.sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: {
          level: 'warn',
          child: () => ({
            level: 'warn',
            fatal: () => {},
            error: () => {},
            warn: () => {},
            info: () => {},
            debug: () => {},
            trace: () => {},
            child: () => this
          })
        }
      });

      this.sock.ev.on('connection.update', (update: any) => {
        const { connection, lastDisconnect, qr } = update as ConnectionUpdate;
        
        if (qr) {
          console.log('📱 Scannez ce QR code avec WhatsApp :');
          QRCode.generate(qr, { small: true });
        }
        
        if (connection === 'close') {
          const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
          console.log('🔌 Connexion fermée, reconnexion...', shouldReconnect);
          if (shouldReconnect) {
            setTimeout(() => this.initialize(), 3000);
          }
        } else if (connection === 'open') {
          console.log('✅ WhatsApp connecté !');
          this.isConnected = true;
        }
      });

      this.sock.ev.on('creds.update', saveCreds);
    } catch (error) {
      console.error('❌ Erreur WhatsApp:', error);
    }
  }

  async sendMessage(to: string, message: string): Promise<boolean> {
    try {
      if (!this.isConnected || !this.sock) {
        console.log('❌ WhatsApp non connecté');
        return false;
      }

      // Format du numéro : 22670123456@s.whatsapp.net (Burkina Faso +226)
      const cleanNumber = to.replace(/\D/g, '');
      const jid = `${cleanNumber}@s.whatsapp.net`;
      
      await this.sock.sendMessage(jid, { text: message });
      console.log(`✅ Message envoyé à ${to}`);
      return true;
    } catch (error) {
      console.error('❌ Erreur envoi message:', error);
      return false;
    }
  }

  async sendOrderConfirmation(phone: string, orderNumber: string, total: number): Promise<boolean> {
    const message = `🌞 *ZIDA SOLAIRE - Confirmation de commande*

Bonjour ! Votre commande a été confirmée avec succès.

📋 *Numéro de commande :* ${orderNumber}
💰 *Montant total :* ${total.toLocaleString()} FCFA

Nous vous recontacterons bientôt pour la livraison.

Merci de votre confiance ! 🙏

_ZIDA SOLAIRE - L'énergie solaire au Burkina Faso_`;

    return this.sendMessage(phone, message);
  }

  async sendQuoteNotification(phone: string, quoteNumber: string, customerName: string): Promise<boolean> {
    const message = `🌞 *ZIDA SOLAIRE - Votre devis est prêt !*

Bonjour ${customerName} ! 👋

Votre devis personnalisé est maintenant disponible :

📋 *Numéro de devis :* ${quoteNumber}
💡 *Projet :* Installation panneau solaire

Vous pouvez consulter les détails via notre site web ou nous contacter directement.

Des questions ? Répondez à ce message ! 📱

_ZIDA SOLAIRE - Votre partenaire en énergie renouvelable_`;

    return this.sendMessage(phone, message);
  }

  async sendWelcomeMessage(phone: string, firstName: string): Promise<boolean> {
    const message = `🎉 *Bienvenue chez ZIDA SOLAIRE !*

Bonjour ${firstName} ! 👋

Merci de vous être inscrit sur notre plateforme.

🌞 Découvrez nos solutions d'énergie solaire adaptées au Burkina Faso :
• Panneaux solaires résidentiels
• Solutions commerciales 
• Installations industrielles

Questions ? Répondez directement à ce message !

_ZIDA SOLAIRE - L'avenir énergétique du Burkina Faso_ 🇧🇫`;

    return this.sendMessage(phone, message);
  }

  // Méthode pour vérifier le statut de connexion
  isWhatsAppConnected(): boolean {
    return this.isConnected;
  }

  // Méthode pour déconnecter proprement
  async disconnect(): Promise<void> {
    if (this.sock) {
      await this.sock.logout();
      this.sock = null;
      this.isConnected = false;
      console.log('🔌 WhatsApp déconnecté');
    }
  }
}
