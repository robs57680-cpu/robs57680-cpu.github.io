# La Course du Nouvel An
- `index.html` : écran à afficher sur la télé (ordinateur, Chrome de préférence).
- `telecommande.html` : s'ouvre sur le téléphone en scannant le QR code de l'écran.
- La liaison est directe entre les deux appareils (WebRTC, via le service public PeerJS pour la mise en relation). Scores et photos restent dans le navigateur de l'ordinateur.
- `data.js` contient les défis. `secret.js` est brouillé exprès : pas de triche !
