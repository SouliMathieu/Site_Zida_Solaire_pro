<?php
// Configuration pour XAMPP - ZIDA SOLAIRE
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
define('DB_PASS', ''); // Vide par défaut sur XAMPP
define('DB_NAME', 'zida_solaire');
define('DB_PORT', '3306');

// Vérification de la connexion
try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";port=" . DB_PORT, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Connexion MySQL XAMPP réussie\n";
    
    // Créer la base de données si elle n'existe pas
    $pdo->exec("CREATE DATABASE IF NOT EXISTS " . DB_NAME . " CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "✅ Base de données 'zida_solaire' créée\n";
    
} catch(PDOException $e) {
    echo "❌ Erreur de connexion: " . $e->getMessage() . "\n";
}
?>
