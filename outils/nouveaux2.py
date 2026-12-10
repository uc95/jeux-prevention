# -*- coding: utf-8 -*-
# © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
"""Modules ajoutés le 10 décembre 2026.

Sources vérifiées le 10 décembre 2026 :
- ameli.fr (forum officiel, réponses d'experts) : la carte Vitale n'a pas de date d'expiration ; elle se
  renouvelle en cas de vol, perte, casse, dysfonctionnement ou changement d'état civil. L'Assurance Maladie
  ne demande jamais d'informations médicales, de numéro de sécurité sociale ou de coordonnées bancaires en
  dehors du compte ameli. Signalement des SMS au 33700.
- CIC (alerte fraude) : SMS « mise à jour carte Vitale », puis envoi d'un faux coursier pour récupérer la carte.
- Assurance Maladie (communiqué relayé) : faux appels « pour aider à créer Mon espace santé » qui demandent
  les identifiants FranceConnect.
- economie.gouv.fr (DGCCRF) : faux sites administratifs ; acte de naissance, casier judiciaire, points du
  permis gratuits ; .gouv.org / .gouv.com non officiels ; tricolore et Marianne ne prouvent rien ; carte grise
  sur le site de l'ANTS ; un professionnel peut faire payer s'il respecte des règles (prix clairs).
- sante.fr, info.gouv.fr, service-public.gouv.fr : canicule (boire environ 1,5 litre par jour, volets fermés
  le jour, mouiller la peau, endroit frais, pas d'alcool, éviter les efforts, conseil du médecin ou du
  pharmacien pour les traitements, registre communal gratuit et confidentiel, Canicule info service
  0 800 06 66 66, malaise : 15).
- info.gouv.fr, sante.fr, Météo-France : grand froid (ne pas surchauffer et bien ventiler, se couvrir la tête
  et les extrémités, bonnes chaussures, reporter les sorties non indispensables, l'alcool ne réchauffe pas,
  personnes âgées qui ne se plaignent pas du froid, 115 pour une personne à la rue, signes de l'hypothermie,
  15 ou 18).
"""

SANTE = [
 {"stat": "SMS carte Vitale qui expire",
  "support": {"type": "sms", "de": "AMELI", "initiale": "💚", "couleur": "#0C7E6F", "sous": "06 28 41 77 90",
   "texte": "AMELI : [[votre carte Vitale arrive à expiration|Le faux prétexte|Une carte Vitale n’a pas de date d’expiration.]]. Renouvelez-la [[avant le 15/12|L’urgence|On vous presse pour que vous ne réfléchissiez pas.]] sur [[ameli-renouvellement-carte.fr|Le lien|Ce n’est pas ameli.fr, le seul site de l’Assurance Maladie.]]"},
  "reponse": "oui",
  "explication": "C’est une arnaque. La carte Vitale n’expire pas : on la change seulement en cas de perte, de vol, de casse ou de changement de nom. Je ne clique pas, et je transfère le SMS au 33700.",
  "facile": "C’est une arnaque. Ma carte Vitale n’expire pas. Je ne clique pas."},
 {"stat": "Mail faux remboursement Ameli",
  "support": {"type": "mail", "de": "Assurance Maladie", "adresse": "[[remboursement@ameli-sante-info.com|L’adresse|Ce n’est pas une adresse de l’Assurance Maladie.]]", "logo": "Ameli",
   "objet": "[[Un remboursement de 48,70 euros vous attend|L’argent promis|L’appât : on vous promet de l’argent.]]",
   "texte": "Pour recevoir votre remboursement, [[confirmez vos coordonnées bancaires|La demande bancaire|L’Assurance Maladie ne demande jamais vos coordonnées bancaires par mail.]] sous 72 heures.",
   "bouton": "[[Recevoir mon remboursement|Le bouton|Il mène vers un faux site qui vole les numéros de carte.]]"},
  "reponse": "oui",
  "explication": "C’est une arnaque. L’Assurance Maladie ne demande jamais vos coordonnées bancaires, votre numéro de sécurité sociale ou des informations médicales par mail ou par SMS. Pour vérifier, j’ouvre moi-même mon compte ameli.",
  "facile": "C’est une arnaque. Ameli ne demande jamais mes coordonnées bancaires par mail."},
 {"stat": "Appel aide création Mon espace santé",
  "support": {"type": "appel", "de": "Conseiller santé", "icone": "🩺", "numero": "01 84 60 22 15",
   "texte": "« Bonjour, je vous appelle [[pour vous aider à créer votre Mon espace santé|L’aide non demandée|Vous n’avez rien demandé.]]. [[Donnez-moi votre identifiant et votre mot de passe FranceConnect|Les identifiants|Personne ne doit vous demander vos mots de passe.]], je m’occupe de tout. »"},
  "reponse": "oui",
  "explication": "C’est une arnaque. Personne n’a besoin de vos identifiants ou de vos mots de passe pour vous aider : avec eux, on peut entrer dans vos comptes. Je raccroche. Pour Mon espace santé, je me fais aider par un proche, à France services ou par un volontaire, à côté de moi.",
  "facile": "C’est une arnaque. Je ne donne jamais mon mot de passe. Je raccroche."},
 {"stat": "Coursier pour récupérer la carte Vitale",
  "support": {"type": "appel", "de": "Service Vitale", "icone": "💳", "numero": "Numéro masqué",
   "texte": "« [[Votre carte Vitale a été piratée|La peur|On vous fait peur pour que vous obéissiez.]]. Ne vous inquiétez pas, [[un coursier passe la récupérer cet après-midi|Le coursier|On ne remet jamais une carte à un coursier.]] pour la détruire, et on vous en envoie une nouvelle. »"},
  "reponse": "oui",
  "explication": "C’est une arnaque. Aucun organisme n’envoie un coursier chercher votre carte Vitale ou votre carte bancaire. Je raccroche, je n’ouvre pas, et je préviens un proche.",
  "facile": "C’est une arnaque. Je ne donne ma carte à personne. Je n’ouvre pas."},
 {"stat": "Mail suivi Mon espace santé piégé",
  "support": {"type": "mail", "de": "Mon espace santé", "adresse": "[[suivi@monespacesante-dossier.com|L’adresse|Ce n’est pas l’adresse officielle de Mon espace santé.]]", "logo": "Santé",
   "objet": "[[Un élément nécessite votre attention|Le message vague|Le message ne dit rien de précis, pour vous pousser à cliquer.]]",
   "texte": "Un professionnel de santé a déposé un document. [[Connectez-vous avec votre numéro de sécurité sociale et votre carte bancaire|La carte bancaire|Mon espace santé ne demande jamais de carte bancaire.]] pour le consulter.",
   "bouton": "[[Voir le document|Le bouton|Il mène vers un faux site.]]"},
  "reponse": "oui",
  "explication": "C’est une arnaque. Mon espace santé est gratuit : il ne demande jamais de carte bancaire. Pour lire un vrai document, je n’utilise pas le lien : j’ouvre moi-même l’application ou le site monespacesante.fr.",
  "facile": "C’est une arnaque. Mon espace santé est gratuit. Je ne clique pas sur le lien."},
 {"stat": "Vrai compte ameli ouvert soi-même",
  "support": {"type": "site", "adresse": "ameli.fr", "titre": "Mon compte ameli : mes derniers remboursements",
   "texte": "Consultation du 3 décembre, Dr Martin : remboursé 18,90 euros. Vous avez 1 nouveau message dans votre messagerie.", "bouton": "Lire mon message"},
  "reponse": "non",
  "explication": "Pas d’arnaque : c’est le site officiel ameli.fr, et vous l’avez ouvert vous-même. Les vrais messages de l’Assurance Maladie se lisent dans la messagerie du compte ameli.",
  "facile": "Pas d’arnaque. C’est le vrai site ameli.fr. Je l’ai ouvert moi-même.",
  "rassurant": ["L’adresse est bien ameli.fr.", "Vous avez ouvert le site vous-même.", "On ne vous demande ni code, ni carte bancaire."]},
]

GRATUIT = [
 {"carte": "👶", "stat": "V/F acte de naissance gratuit", "texte": "« Un extrait d’acte de naissance, c’est gratuit sur le site officiel. »", "reponse": "vrai",
  "explication": "Vrai. Demander un acte de naissance est gratuit. Des sites privés le font payer jusqu’à 50 euros pour la même démarche.",
  "facile": "Vrai. L’acte de naissance est gratuit."},
 {"carte": "🚗", "stat": "V/F points du permis payants", "texte": "« Pour connaître les points de mon permis, je dois payer. »", "reponse": "faux",
  "explication": "Faux. Consulter ses points de permis est gratuit sur le site officiel. Un site qui fait payer cette démarche n’est pas un site de l’État.",
  "facile": "Faux. Voir mes points de permis est gratuit."},
 {"carte": "📄", "stat": "V/F casier judiciaire payant", "texte": "« Un extrait de casier judiciaire coûte environ 40 euros. »", "reponse": "faux",
  "explication": "Faux. L’extrait de casier judiciaire est gratuit sur le site officiel. Certains sites privés le font payer près de 40 euros.",
  "facile": "Faux. Le casier judiciaire est gratuit."},
 {"carte": "🌐", "stat": "V/F gouv.org officiel", "texte": "« Un site qui finit par .gouv.org est un site officiel de l’État. »", "reponse": "faux",
  "explication": "Faux. Les sites de l’État finissent par .gouv.fr. Une adresse en .gouv.org ou .gouv.com n’est pas officielle.",
  "facile": "Faux. Le site de l’État finit par .gouv.fr."},
 {"carte": "🇫🇷", "stat": "V/F drapeau prouve officiel", "texte": "« Si le site affiche le drapeau bleu-blanc-rouge ou Marianne, il est officiel. »", "reponse": "faux",
  "explication": "Faux. Les faux sites copient les couleurs et les logos de l’État. Seule l’adresse compte : elle doit finir par .gouv.fr.",
  "facile": "Faux. Le drapeau ne prouve rien. Je regarde l’adresse."},
 {"carte": "🧭", "stat": "V/F passer par service-public", "texte": "« Avant une démarche, je passe par service-public.gouv.fr, qui m’envoie vers le bon site. »", "reponse": "vrai",
  "explication": "Vrai. C’est le meilleur point de départ : service-public.gouv.fr donne le site officiel de chaque démarche et dit si elle est payante.",
  "facile": "Vrai. Je commence par service-public.gouv.fr."},
 {"carte": "🪪", "stat": "V/F carte grise frais de service", "texte": "« Pour la carte grise, je passe par le site officiel de l’ANTS : je paie la taxe, sans frais de service. »", "reponse": "vrai",
  "explication": "Vrai. Sur le site de l’ANTS, on paie seulement la taxe prévue. Les sites privés ajoutent souvent des frais de service, parfois près de 30 euros.",
  "facile": "Vrai. Sur le site de l’ANTS, pas de frais en plus."},
 {"carte": "⚖️", "stat": "V/F site privé peut faire payer", "texte": "« Un site privé a le droit de faire payer son aide, s’il affiche clairement ses prix. »", "reponse": "vrai",
  "explication": "Vrai. C’est autorisé, à condition d’annoncer les prix clairement. Mais la démarche officielle reste gratuite : on n’a pas besoin de payer un intermédiaire.",
  "facile": "Vrai. C’est permis. Mais la démarche officielle est gratuite."},
]

CANICULE = [
 {"carte": "💧", "stat": "V/F attendre la soif pour boire", "texte": "« Quand il fait très chaud, j’attends d’avoir soif pour boire. »", "reponse": "faux",
  "explication": "Faux. Avec l’âge, on sent moins la soif. On boit régulièrement, environ un litre et demi d’eau par jour, sans attendre d’avoir soif.",
  "facile": "Faux. Je bois souvent, même sans soif."},
 {"carte": "🪟", "stat": "V/F volets fermés le jour", "texte": "« Je ferme les volets le jour, et j’aère la nuit quand il fait plus frais. »", "reponse": "vrai",
  "explication": "Vrai. C’est le meilleur moyen de garder la maison au frais.",
  "facile": "Vrai. Volets fermés le jour, fenêtres ouvertes la nuit."},
 {"carte": "🧽", "stat": "V/F mouiller sa peau", "texte": "« Je mouille mon visage, mes bras et mon cou plusieurs fois par jour. »", "reponse": "vrai",
  "explication": "Vrai. Un gant humide ou un brumisateur rafraîchit le corps.",
  "facile": "Vrai. Je me mouille le visage et les bras."},
 {"carte": "🍷", "stat": "V/F alcool contre la chaleur", "texte": "« Un petit verre d’alcool aide à supporter la chaleur. »", "reponse": "faux",
  "explication": "Faux. Pendant une canicule, on ne boit pas d’alcool : il fait perdre de l’eau au corps.",
  "facile": "Faux. Pas d’alcool quand il fait très chaud."},
 {"carte": "🏛️", "stat": "V/F endroit frais quelques heures", "texte": "« Je passe quelques heures par jour dans un endroit frais. Ma mairie peut m’indiquer les lieux climatisés. »", "reponse": "vrai",
  "explication": "Vrai. Quelques heures au frais chaque jour font du bien au corps. Supermarché, médiathèque, salle municipale : la mairie connaît les lieux climatisés.",
  "facile": "Vrai. Je vais quelques heures dans un endroit frais."},
 {"carte": "📋", "stat": "V/F registre canicule mairie", "texte": "« Je peux m’inscrire sur le registre de ma mairie pour qu’on prenne de mes nouvelles pendant une canicule. »", "reponse": "vrai",
  "explication": "Vrai. Ce registre est gratuit et confidentiel. Pendant une canicule, la mairie appelle les personnes inscrites et leur propose de l’aide.",
  "facile": "Vrai. La mairie peut m’appeler pendant la canicule."},
 {"carte": "🧹", "stat": "V/F gros ménage pendant canicule", "texte": "« Pendant la canicule, j’en profite pour faire un grand ménage et le jardin. »", "reponse": "faux",
  "explication": "Faux. On évite les efforts pendant les fortes chaleurs. Le ménage et le jardin attendront.",
  "facile": "Faux. J’évite les efforts quand il fait très chaud."},
 {"carte": "💊", "stat": "V/F traitement conseil pharmacien", "texte": "« Si je prends un traitement, je demande conseil à mon médecin ou à mon pharmacien. »", "reponse": "vrai",
  "explication": "Vrai. Certains médicaments demandent des précautions quand il fait très chaud. On n’arrête jamais un traitement seul : on demande conseil.",
  "facile": "Vrai. Je demande à mon médecin ou à mon pharmacien."},
]

FROID = [
 {"carte": "🥃", "stat": "V/F alcool réchauffe", "texte": "« Un petit verre d’alcool réchauffe quand il fait très froid. »", "reponse": "faux",
  "explication": "Faux. L’alcool ne réchauffe pas. Il donne une fausse impression de chaleur et cache les signes du froid.",
  "facile": "Faux. L’alcool ne réchauffe pas."},
 {"carte": "🌡️", "stat": "V/F surchauffer son logement", "texte": "« Pendant un grand froid, je chauffe au maximum et je n’aère plus. »", "reponse": "faux",
  "explication": "Faux. On chauffe sans surchauffer, et on aère un peu chaque jour pour renouveler l’air : c’est aussi ce qui protège du monoxyde de carbone.",
  "facile": "Faux. Je chauffe sans exagérer, et j’aère un peu chaque jour."},
 {"carte": "🧣", "stat": "V/F tête mains pieds couverts", "texte": "« Pour sortir, je couvre ma tête, mes mains et mes pieds, et je mets des chaussures qui ne glissent pas. »", "reponse": "vrai",
  "explication": "Vrai. On perd beaucoup de chaleur par la tête et les extrémités. Et de bonnes chaussures évitent les chutes sur le verglas.",
  "facile": "Vrai. Bonnet, gants, et des chaussures qui ne glissent pas."},
 {"carte": "🗓️", "stat": "V/F reporter sorties non indispensables", "texte": "« Pendant un très grand froid, je reporte les sorties qui ne sont pas indispensables. »", "reponse": "vrai",
  "explication": "Vrai. On limite les efforts et les sorties, surtout en voiture. On peut faire livrer ses courses ou demander à un voisin.",
  "facile": "Vrai. Je sors seulement si c’est nécessaire."},
 {"carte": "👵", "stat": "V/F personne âgée dit quand froid", "texte": "« Une personne âgée dit toujours quand elle a froid. »", "reponse": "faux",
  "explication": "Faux. Avec l’âge, on sent moins le froid, et beaucoup ne se plaignent pas. Je prends des nouvelles de mes proches et de mes voisins âgés ou isolés.",
  "facile": "Faux. On ne sent pas toujours le froid. Je prends des nouvelles de mes voisins."},
 {"carte": "🛌", "stat": "V/F 115 personne à la rue", "texte": "« Je vois une personne à la rue en danger à cause du froid : j’appelle le 115. »", "reponse": "vrai",
  "explication": "Vrai. Le 115 est gratuit, jour et nuit : il trouve un abri ou envoie une équipe. Si la personne semble mal, j’appelle le 15.",
  "facile": "Vrai. Le 115 aide les personnes à la rue."},
 {"carte": "🥶", "stat": "V/F signes hypothermie appeler", "texte": "« Une personne parle lentement, a du mal à marcher et semble perdue après avoir eu froid : j’appelle le 15. »", "reponse": "vrai",
  "explication": "Vrai. Ce sont des signes d’hypothermie, quand le corps est trop refroidi. J’appelle le 15 ou le 18, et je la couvre en attendant.",
  "facile": "Vrai. C’est grave. J’appelle le 15 et je la couvre."},
]
