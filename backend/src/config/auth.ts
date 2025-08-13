export const jwtConfig = {
  secret: process.env.JWT_SECRET || 'your_super_secret_key_change_me',
  expiresIn: '1h' as const,
  refreshExpiresIn: '7d' as const
};
