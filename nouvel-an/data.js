// Contenu de la soirée. {couleur} {lettre} sont tirés au sort, {A} {B} = joueurs tirés, {J} = juge.
// cat : vitesse adresse physique duel tete spectacle equipe photo
// secs : durée du chrono · team : 2 (duos) ou 3 (trios) · calm:false = pas proposé après minuit
const DEFIS = [
  {id:1,cat:'vitesse',pts:1,secs:60,auto:1,q:'Qui a rapporté son objet à temps ?',t:'Chasse à la couleur',d:'1 minute pour rapporter un objet {couleur}, un par personne. Tous ceux qui reviennent à temps gagnent 1 point !'},
  {id:2,cat:'vitesse',pts:1,t:'Antiquité',d:"Rapportez un objet plus vieux que l'hôte. Le premier revenu gagne !"},
  {id:3,cat:'vitesse',pts:1,t:'La bonne lettre',d:'Trouvez un objet qui commence par la lettre {lettre}. Le premier gagne !'},
  {id:4,cat:'vitesse',pts:1,secs:30,t:'Microscopique',d:"30 secondes pour rapporter l'objet le plus petit possible."},
  {id:5,cat:'vitesse',pts:1,t:'Rond, mou et bleu',d:'Trouvez quelque chose de rond, de mou et de bleu. Un seul objet, ou presque !'},
  {id:6,cat:'vitesse',pts:1,t:"À l'envers",d:"Mettez votre pull ou votre veste à l'envers. Le premier habillé gagne !"},
  {id:7,cat:'vitesse',pts:1,t:'Cinq matières',d:'Touchez cinq matières différentes en les annonçant : bois, métal, tissu…'},
  {id:8,cat:'vitesse',pts:1,t:'Calendrier muet',d:"Rangez-vous par date d'anniversaire, sans dire un mot. 1 point chacun si c'est réussi !"},

  {id:9,m:{gobelet:1,bouchon:1},cat:'adresse',pts:2,t:'Bouchon volant',d:'Lancez un bouchon dans un verre en plastique. Trois essais chacun.'},
  {id:10,m:{cartes:2},cat:'adresse',pts:2,secs:60,t:'Château de cartes',d:'60 secondes pour construire la plus haute tour de cartes.'},
  {id:11,m:{bouteille:1},cat:'adresse',pts:2,t:'Bottle flip',d:"Lancez une bouteille d'eau : elle doit retomber debout. Chacun son tour, le premier qui réussit gagne."},
  {id:12,m:{cuillere:'j'},cat:'adresse',pts:2,t:'Nez de cuillère',d:'Tenez une cuillère sur votre nez. Le dernier à la garder gagne !'},
  {id:13,m:{chaussette:5,saladier:1},cat:'adresse',pts:2,t:'Chaussette basket',d:'Lancez des chaussettes en boule dans un saladier. Cinq lancers chacun.'},
  {id:14,m:{de:6},cat:'adresse',pts:2,t:'Six dés, une main',d:"Chacun son tour, empilez six dés d'une seule main. Le plus rapide gagne !"},
  {id:15,m:{papier:'j'},cat:'adresse',pts:2,secs:120,t:'Compagnie aérienne',d:'2 minutes pour plier un avion en papier, puis concours du plus long vol.'},
  {id:16,m:{biscuit:'j'},cat:'adresse',pts:2,t:'Biscuit acrobate',d:'Faites glisser un biscuit de votre front à votre bouche, sans les mains.'},

  {id:17,cat:'physique',pts:1,calm:false,t:'La roulade',d:'Dégagez le salon : une roulade chacun. La plus stylée gagne, vote à main levée !'},
  {id:18,cat:'physique',pts:1,calm:false,t:'Flamant rose',d:'En équilibre sur un pied, les yeux fermés. Le dernier debout gagne.'},
  {id:19,cat:'physique',pts:1,calm:false,t:'La chaise invisible',d:'Dos au mur, cuisses à l’horizontale. Le dernier à tenir gagne !'},
  {id:20,cat:'physique',pts:1,t:'La statue',d:'Plus personne ne bouge. Le dernier immobile gagne !'},
  {id:21,m:{livre:'j'},cat:'physique',pts:1,t:'Défilé littéraire',d:'Traversez le salon avec un livre sur la tête. Le premier arrivé sans le faire tomber gagne.'},
  {id:22,cat:'physique',pts:1,calm:false,t:'Sans les mains',d:'Assis par terre, relevez-vous sans utiliser les mains. Le premier debout gagne.'},
  // win : créneaux en minutes depuis minuit où ce défi passe en priorité (22 h 45 à 23 h 30, 0 h 25 à 1 h 30)
  {id:48,m:{justdance:1},cat:'physique',pts:2,win:[[1365,1410],[25,90]],q:'Qui a tenu les 3 danses ?',t:'Marathon Just Dance',d:'Enchaînez 3 danses de Just Dance sans vous arrêter. Tous ceux qui vont au bout gagnent 2 points !'},

  {id:23,cat:'duel',pts:2,t:'Pierre-feuille-ciseaux',d:'{A} contre {B}, en 3 manches gagnantes.'},
  {id:24,cat:'duel',pts:2,t:'Bataille de regards',d:'{A} contre {B}. Le premier qui cligne des yeux a perdu.'},
  {id:25,cat:'duel',pts:2,t:'Bataille de pouces',d:'{A} contre {B}, en 2 manches gagnantes.'},
  {id:26,cat:'duel',pts:2,t:'Celui qui rit a perdu',d:'{A} contre {B}, face à face. Tous les autres ont le droit de faire les idiots.'},
  {id:27,m:{papier:2,crayon:2},cat:'duel',pts:2,secs:30,judge:1,t:'Portrait à l’aveugle',d:"{A} et {B} se dessinent l'un l'autre en 30 secondes, les yeux fermés. {J} choisit le plus ressemblant, et ne parie pas."},

  {id:28,cat:'tete',pts:1,sp:'seq',t:'Mémoire des couleurs',d:"Regardez bien la suite de couleurs, puis récitez-la dans l'ordre."},
  {id:29,m:{objet:8},cat:'tete',pts:1,secs:20,judge:1,t:"L'objet disparu",d:"Regardez la table pendant 20 secondes, puis fermez les yeux. {J} retire un objet : lequel ?"},
  {id:30,cat:'tete',pts:1,sp:'minute',t:'Une minute pile',d:'Sans montre, dites « stop » quand vous pensez que 60 secondes sont passées.'},
  {id:31,cat:'tete',pts:1,secs:15,t:'Arche de Noé',d:'Chacun son tour, citez 10 animaux en 15 secondes. Pas deux fois le même !'},
  {id:32,cat:'tete',pts:1,secs:120,t:'Ni oui ni non',d:"Pendant 2 minutes, interdit de dire oui ou non. Posez-vous des questions pièges ! 1 point aux survivants."},

  {id:33,cat:'spectacle',pts:2,judge:1,t:'Cri de la bête',d:"La meilleure imitation d'animal. {J} est juge !"},
  {id:34,cat:'spectacle',pts:2,judge:1,t:'Téléachat',d:'Prenez un objet du salon et vendez-le en 30 secondes. {J} achète le meilleur !'},
  {id:35,cat:'spectacle',pts:2,judge:1,t:'Danse inconnue',d:'Inventez une danse de 20 secondes et donnez-lui un nom. {J} est juge !'},
  {id:36,cat:'spectacle',pts:2,judge:1,t:'Météo secrète',d:'Présentez la météo de demain en chuchotant. {J} est juge !'},
  {id:37,cat:'spectacle',pts:2,judge:1,t:'Copie conforme',d:'Imitez un autre joueur, avec gentillesse. {J} doit deviner qui et choisit le meilleur.'},

  {id:38,cat:'equipe',pts:1,secs:60,team:2,sp:'mime',t:'Mimes en duo',d:"60 secondes par équipe : l'un mime les mots du téléphone, l'autre devine."},
  {id:39,m:{orange:2},cat:'equipe',pts:1,team:3,t:"L'orange baladeuse",d:'Faites passer une orange sous le menton dans toute votre équipe, sans les mains.'},
  {id:40,m:{gobelet:20},cat:'equipe',pts:1,secs:120,team:3,t:'Pyramide de gobelets',d:'2 minutes pour monter la plus haute pyramide de gobelets.'},
  {id:41,cat:'equipe',pts:1,secs:60,team:2,sp:'chanson',t:'Fredonnage',d:"60 secondes par équipe : l'un fredonne les chansons du téléphone, l'autre devine."},

  // sides:2 = tout le monde en deux équipes
  {id:49,m:{gobelet:12,pingpong:2,eau:1},cat:'materiel',pts:2,sides:2,t:'Pong à l’eau',d:'6 gobelets par équipe, avec un fond d’eau. Lancez la balle à tour de rôle : un gobelet touché est retiré. La première équipe qui vide le camp adverse gagne !'},
  {id:50,m:{gobelet:'j'},cat:'materiel',pts:2,sides:2,t:'Gobelets retournés',d:'En relais : gobelet posé au bord de la table, retournez-le d’une pichenette. Quand il tient, au suivant ! La première équipe qui finit gagne.'},
  {id:51,m:{pingpong:1},cat:'materiel',pts:2,sides:2,t:'Foot soufflé',d:'Une équipe de chaque côté de la table, mains dans le dos. Soufflez la balle dans le camp adverse. La première équipe à 3 buts gagne !'},
  {id:52,m:{gobelet:12,chaussette:2},cat:'materiel',pts:2,sides:2,t:'Chamboule-tout',d:'Une pyramide de 6 gobelets par équipe. Un lancer de chaussettes chacun : l’équipe qui en fait tomber le plus gagne.'},
  {id:53,m:{cuillere:2,pingpong:2},cat:'materiel',pts:1,sides:2,t:'Relais à la cuillère',d:'Traversez le salon avec une balle dans une cuillère, puis passez le relais. Balle tombée : on repart du début !'},
  {id:54,m:{paille:'j',papier:1,saladier:2},cat:'materiel',pts:1,sides:2,secs:60,t:'Aspirateurs humains',d:'60 secondes pour transporter des petits morceaux de papier dans votre saladier, en les aspirant avec une paille. Le plus rempli gagne !'},
  {id:55,m:{ballon:2},cat:'materiel',pts:1,sides:2,t:'Ballon en l’air',d:'Un ballon par équipe, il ne doit jamais toucher le sol. Interdit de le toucher deux fois de suite. La dernière équipe en jeu gagne !'},
  {id:56,m:{pq:2},cat:'materiel',pts:1,sides:2,secs:120,t:'La momie',d:'2 minutes pour enrouler un coéquipier de papier toilette, sans couvrir le nez ni la bouche. La momie la plus complète gagne !'},
  {id:57,m:{piece:6,scotch:1},cat:'materiel',pts:1,sides:2,t:'Curling de table',d:'Une cible en ruban adhésif au bout de la table, 3 pièces par équipe. Faites-les glisser : la plus proche du centre gagne.'},

  {id:42,cat:'photo',pts:0,t:'Pochette de rock',d:"Vous êtes un groupe de rock. C'est la photo de votre premier album !"},
  {id:43,cat:'photo',pts:0,t:'Photo de famille ratée',d:'Personne ne regarde au bon endroit, tout le monde fait une tête bizarre.'},
  {id:44,cat:'photo',pts:0,t:'Film catastrophe',d:'Quelque chose d’énorme arrive derrière le photographe. Panique générale !'},
  {id:45,cat:'photo',pts:0,t:'Super-héros',d:'Chacun sa pose, chacun son pouvoir. Sauvez le réveillon !'},
  {id:46,cat:'photo',pts:0,t:'Tableau de musée',d:'Recréez une grande peinture ancienne : drapés, regards au loin et drame.'},
  {id:47,cat:'photo',pts:0,newyear:1,t:"Première photo de l'année",d:'Tout le monde ensemble, avec le plus grand sourire de l’année !'},
];
const FINALE = {id:99,cat:'finale',pts:2,t:'La grande finale',d:'Tournoi de pierre-feuille-ciseaux : tout le monde joue, les perdants encouragent leur vainqueur. Le dernier champion gagne 2 points !'};

const GAGES = [
  ['Chuchoter','Parle en chuchotant pendant 5 minutes.'],
  ['Changement de place','Échange ta place avec la personne en face de toi.'],
  ['Robot','Bouge comme un robot jusqu’au prochain défi.'],
  ['Commentateur','Commente tout ce qui se passe comme un match pendant 3 minutes.'],
  ['Main molle','Joue avec ton autre main pendant 10 minutes.'],
  ['Majesté','Tout le monde t’appelle « Votre Majesté » pendant 10 minutes.'],
  ['Chanteur','Réponds en chantant pendant 3 minutes.'],
  ['Compliments','Fais un compliment sincère à chaque joueur.'],
  ['Majordome','Apporte à manger ou un verre d’eau à qui le demande pendant 5 minutes.'],
  ['Accent','Garde un accent de ton choix pendant 5 minutes.'],
  ['Tour d’honneur','Fais le tour de la table en saluant la foule.'],
  ['Couvre-chef','Porte un objet insolite sur la tête pendant 5 minutes.'],
];
// quantité 'j' = une par joueur
const MATERIEL = {gobelet:'Gobelets en plastique',pingpong:'Balles de ping-pong',eau:'Carafe d’eau',cartes:'Paquets de cartes',de:'Dés',bouchon:'Bouchon',bouteille:'Petite bouteille d’eau, remplie au tiers',cuillere:'Cuillères à soupe',chaussette:'Paires de chaussettes en boule',saladier:'Saladiers',papier:'Feuilles de papier',crayon:'Crayons',biscuit:'Biscuits plats',livre:'Livres',objet:'Petits objets variés',orange:'Oranges',paille:'Pailles',ballon:'Ballons de baudruche',pq:'Rouleaux de papier toilette',piece:'Pièces de monnaie',scotch:'Ruban adhésif',justdance:'Console avec Just Dance et 3 chansons choisies'};
const COULEURS = ['rouge','bleu','vert','jaune','orange','rose','violet','marron','gris','doré'];
const LETTRES = 'ABCDFLMPRSTV'.split('');
const MIMES = ['Le ski','Un pingouin','Se brosser les dents','Un chef d’orchestre','Une trottinette','Un sumo','Le Père Noël','Une girouette','Un dentiste','Un crabe','La machine à laver','Un astronaute','Faire des crêpes','Un kangourou','Un fantôme','La pêche','Un bébé','Une star du tapis rouge','Changer une roue','Le karaté','Une momie','Promener un gros chien','Un aspirateur','Un pirate','Le moustique','Jouer du violon','Un escargot','Monter une tente','Un gardien de but','Un parapluie dans le vent'];
const CHANSONS = ['Au clair de la lune','Frère Jacques','Vive le vent','Joyeux anniversaire','La Marseillaise','Petit Papa Noël','Alouette','Sur le pont d’Avignon','Une souris verte','Jingle Bells','Champs-Élysées','We Will Rock You','La Reine des neiges : Libérée, délivrée','Mission impossible (générique)','La Macarena','Les Lacs du Connemara','Star Wars (thème)','Thriller','Il était un petit navire','L’Hymne à la joie'];
const CATS = {vitesse:['Vitesse','#ff7a45'],adresse:['Adresse','#3ee6a8'],physique:['Physique','#ff5d8f'],duel:['Duel','#ff4d4d'],tete:['Tête et mémoire','#5cc8ff'],spectacle:['Spectacle','#c792ff'],equipe:['Équipe','#ffd23f'],materiel:['Adresse en équipe','#ff9f5c'],photo:['Photo de groupe','#ffffff'],finale:['Finale','#ffd23f'],perso:['Défi maison','#3ee6a8']};
const SEQ = [['rouge','#ff4d4d'],['bleu','#3d8bff'],['vert','#35d07f'],['jaune','#ffd23f'],['rose','#ff8ad4'],['blanc','#ffffff']];
