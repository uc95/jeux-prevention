# -*- coding: utf-8 -*-
# © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
"""Les diaporamas des ateliers, sur le site, avec les exercices glissés entre les diapos.

Les images et les textes viennent de outils/preparer_diapos.py (export PDF + lecture de l'API Google Slides).
Ici : les exercices à insérer, les textes des diapos qui ne sont qu'une image, et les vidéos.
"""
import json, os

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

INC_TEL = "https://www.inc-conso.fr/content/un-meilleur-encadrement-du-demarchage-telephonique"
INC_DOMICILE = "https://www.inc-conso.fr/content/demarchage-domicile-les-regles-respecter-avec-le-reseau-des-ctrc"

DECKS = [
 {"id": "arnaques", "theme": "arnaques", "emoji": "📞", "titre": "Les arnaques : ne vous faites pas avoir !",
  "sous": "Au téléphone, sur internet, à domicile et dans la rue.",
  # exercice(s) placé(s) juste APRÈS la diapo indiquée.
  # « q » : en atelier, on ne garde que ces questions (numéros dans la réserve du module, à partir de 0),
  # choisies pour ne pas répéter les diapos et pour tenir le temps (3 questions, environ 5 minutes).
  "exercices": {"h246b68c1d1af4dec_9_104": ["arnaques-banque"],
                # faux policiers (diapo juste avant), faux support technique (nouveau), le fils qui appelle de son numéro (ce n’est pas une arnaque)
                "h7f0fdb309edcf0e6_1_22": [{"module": "arnaques-tel", "q": [2, 4, 5]}],
                # démarchage interdit depuis 2026, isolation à 1 €, signer tout de suite
                "h148948e76e8e00c7_22_0": [{"module": "demarchage-droits", "q": [0, 4, 5]}],
                # les SMS colis, faux proche, Vitale et banque sont déjà sur les diapos : on prend d’autres messages, dont un vrai
                "h6831eb120a414a4_9_38": [{"module": "arnaques-sms", "q": [1, 4, 7]}],
                "h54041c88af1352d_0_0": [{"module": "arnaques-sentiments", "q": [0, 2, 4]}],
                "h148948e76e8e00c7_0_11": [{"module": "demarchage-faux-agents", "q": [1, 4, 5]}],
                "h6831eb120a414a4_2_0": ["gestes-33700"]},
  "titres": {"h281acfd2c10e977c_6_25": "Atelier de prévention des arnaques"},
  "alt": {
   "h281acfd2c10e977c_6_25": ["Atelier de prévention des arnaques, proposé par les volontaires en service civique d’Unis-Cité."],
   "h6831eb120a414a4_9_52": ["Le faux proche par SMS.", "Mise en situation : vous recevez ce SMS. Est-ce une arnaque ?",
                            "SMS reçu du +33 6 12 87 44 30 : « Coucou maman, c’est mon nouveau numéro. J’ai un paiement urgent, tu peux m’aider ? »"],
   "h6831eb120a414a4_9_57": ["Le faux proche par SMS : les signaux.", "1. « Maman » : aucun prénom.", "2. « C’est mon nouveau numéro ».",
                            "3. Il demande de l’argent, vite.", "Le bon réflexe : rappelez votre proche sur son numéro habituel."],
   "h6831eb120a414a4_9_43": ["Le faux SMS colis.", "Mise en situation : vous recevez ce SMS. Est-ce une arnaque ?",
                            "SMS reçu de INFO-COLIS : « ColisExpress : votre colis est bloqué. Payez 1,99 € sous 24 h ici : colis-suivi.info »"],
   "h6831eb120a414a4_9_22": ["Le faux SMS colis : les signaux.", "1. Une petite somme à payer.", "2. « Sous 24 h » : c’est urgent.",
                            "3. Un lien qui n’est pas le site officiel.", "Le bon réflexe : ne cliquez pas, vérifiez sur le site du transporteur."],
   "h6831eb120a414a4_9_62": ["Le faux mail de la banque.", "Mise en situation : vous recevez ce mail. Est-ce une arnaque ?",
                            "Mail reçu de « Service Sécurité », adresse alerte@banq-info.net : « Opération suspecte. Cher client, un paiement de 849 € a été fait. Répondez sous 2 heures ou votre compte sera bloqué. » Bouton : Mes codes."],
   "h6831eb120a414a4_9_67": ["Le faux mail de la banque : les signaux.", "1. Une adresse bizarre.", "2. « Cher client » : pas votre nom.",
                            "3. « Sous 2 heures » : c’est urgent.", "4. Il demande vos codes.", "Le bon réflexe : ne cliquez pas, ouvrez l’application de votre banque."],
   "h6831eb120a414a4_9_33": ["La fausse carte Vitale.", "Mise en situation : vous recevez ce SMS. Est-ce une arnaque ?",
                            "SMS reçu du +33 7 56 48 21 09 : « Votre carte Vitale expire. Renouvelez-la pour éviter la suspension de vos remboursements : vitale-renouv.com »"],
   "h6831eb120a414a4_9_38": ["La fausse carte Vitale : les signaux.", "1. La carte Vitale n’expire pas.", "2. « Suspension » : on vous fait peur.",
                            "3. Un lien à cliquer par SMS.", "Le bon réflexe : ne cliquez pas, allez sur votre compte ameli vous-même."],
   "h60d86a2a9fd9b04a_10_0": ["Le démarcheur ou dépanneur : ses techniques.",
                             "La pression : « Il faut régler en moins d’une semaine, sinon le contrat ne sera pas valide ! »",
                             "L’intrusion : « On peut s’installer à l’intérieur ? »", "Le non-respect de la loi : il ne vous donne pas de devis."],
   "h148948e76e8e00c7_0_4": ["Le démarcheur ou dépanneur : les bons réflexes.", "N’ouvrez la porte à aucun inconnu.",
                            "Ne partagez aucune information personnelle.", "Ne signez aucun contrat sans avoir vérifié les informations légales de l’entreprise."],
   "h148948e76e8e00c7_0_11": ["Les organismes publics : l’exemple des calendriers des pompiers.",
                             "Les vrais pompiers ont une tenue d’uniforme complète, avec l’écusson départemental.",
                             "Le calendrier porte le logo des sapeurs-pompiers de votre département et le nom du centre de secours.",
                             "Ils ne demandent pas d’entrer chez vous.", "Demandez-leur de présenter une carte professionnelle.",
                             "Le don n’est pas obligatoire : il reste libre, et un reçu doit vous être proposé."],
  },
  "videos": {
   # Même vidéo que celle du Drive, publiée par Cybermalveillance.gouv.fr sur sa chaîne YouTube officielle.
   "19ssY5Dmtm54EBKuUdbcT2uDAO-klkmTw": {"titre": "Vidéo : le faux conseiller bancaire", "youtube": "hm6p5izqXbQ",
       "texte": "Un spot de la campagne « Voilà. » de Cybermalveillance.gouv.fr, le service de l’État contre les arnaques en ligne."},
   "1vBQ75uTjh2V6BFBYZUsWg2SEYhJB34QB": {"titre": "Vidéo : la minute info escroquerie « Coucou Papa, coucou Maman »", "youtube": "ogi3I5kzxoE",
       "texte": "Une minute pour savoir réagir au faux proche, par Cybermalveillance.gouv.fr et l’Institut national de la consommation."},
   "1U_nWWU0yD-VZSrxSR0TSK4o0GESiNrtl": {"titre": "Vidéo : le démarchage téléphonique",
       "texte": "Une vidéo « L’Instant Conso » de l’Institut national de la consommation, tournée en 2024. Depuis le 11 août 2026, c’est encore plus simple : une entreprise ne peut plus vous démarcher par téléphone sans votre accord.",
       "lien": INC_TEL, "lien_texte": "▶ Regarder la vidéo sur le site de l’Institut national de la consommation"},
   "1uKa0UK1KHeZPRzOtv2X3T-ml7KBKf0cI": {"titre": "Vidéo : le démarchage à domicile",
       "texte": "Une vidéo « L’Instant Conso » de l’Institut national de la consommation. À retenir : 14 jours pour changer d’avis, et aucun paiement pendant 7 jours.",
       "lien": INC_DOMICILE, "lien_texte": "▶ Regarder la vidéo sur le site de l’Institut national de la consommation"},
   "FOA8qcDE50o": {"titre": "Vidéo : l’hameçonnage (phishing)",
       "texte": "Comme à la pêche, l’escroc lance un hameçon, un SMS ou un mail, et attend que quelqu’un morde."},
   "fpk8apSOjnQ": {"titre": "Vidéo : témoignage « Je ne serai plus une proie »",
       "texte": "Le témoignage d’une victime d’arnaque aux sentiments."},
  }},
 {"id": "chutes", "theme": "chutes", "emoji": "🚶", "titre": "Prévention des chutes : restons debout !",
  "sous": "Les bons réflexes à la maison, dehors… et si on tombe.",
  # p6 (« Combien de dangers voyez-vous ? ») est remplacée par la vidéo du salon (le jeu du salon reste dans les exercices du site).
  "films": {"p6": {"src": "videos/chutes-salon.mp4", "poster": "videos/chutes-salon.webp", "pause": 13.6,
                   "titre": "Le salon de Mme Martin",
                   "texte": "Une petite vidéo sans son. Elle s’arrête sur la question « Combien de dangers voyez-vous ? » : cherchez ensemble, puis regardez les réponses.",
                   "notes": "MISE EN SITUATION : LE SALON DE MME MARTIN (4 min) • Lancer la vidéo (sans son). Elle s’arrête toute seule sur « Combien de dangers voyez-vous ? ». • Laisser le groupe chercher 1 à 2 minutes : chacun montre du doigt ce qu’il voit. • Toucher « Voir les réponses » (ou la touche suivante) : les 6 dangers s’affichent un par un, avec le bon réflexe. • Les 6 dangers : le tapis qui glisse, le fil électrique au sol, les objets qui traînent, le tabouret pour attraper en hauteur, le chat dans les pieds, la lampe éteinte. • La diapo suivante reprend les 6 dangers : demander « Et chez vous, il y a ça ? »."}},
  "exercices": {
                # la diapo vrai/faux reprend déjà le lever, les médicaments, le sport et la vue : on prend les autres
                "p12": [{"module": "chutes-vf", "q": [3, 4, 5]}],
                # après la téléassistance et les aides : on vérifie de mémoire, et non juste après la diapo des 5 étapes
                "p20": ["chutes-relever"], "p18": ["urgences-appel"]},
  "titres": {"p1": "Prévention des chutes"}, "alt": {}, "videos": {},
  # durées prévues en atelier (les notes de ce diaporama n’en donnent pas) ; 2 minutes pour les autres diapos
  "durees": {"p1": 3, "p2": 1, "p3": 4, "p5": 3, "p7": 3, "p8": 4, "p10": 3, "p11": 3, "p12": 3, "p13": 7, "p14": 3,
             "p16": 3, "p17": 3, "p20": 3, "p23": 3, "p24": 5}},
 {"id": "ia", "theme": "ia", "emoji": "🤖", "titre": "L’intelligence artificielle : mode d’emploi",
  "sous": "À quoi ça sert, et les pièges à éviter.",
  "exercices": {"p10": ["ia-discussion"],
                # la diapo vrai/faux reprend déjà « toujours raison », la voix, le code de carte et la fausse vidéo
                "p13": [{"module": "ia-vf", "q": [1, 5, 6]}],
                "p17": [{"module": "ia-voix", "q": [0, 2, 3]}]},
  "titres": {"p1": "L’intelligence artificielle"}, "alt": {}, "videos": {},
  "durees": {"p1": 3, "p2": 1, "p3": 4, "p8": 4, "p9": 3, "p11": 3, "p12": 3, "p13": 3, "p14": 3, "p16": 3, "p17": 3,
             "p19": 12, "qravis_ai": 4, "p22": 3, "p23": 5}},
 # "propose": False : atelier en préparation (pas encore validé par l’équipe) : il n’est pas proposé aux partenaires,
 # ni listé sur le site ; ses pages (diapo-urgences, deroule-urgences) existent pour les volontaires. Les jeux du thème restent en ligne.
 {"id": "urgences", "theme": "urgences", "emoji": "🚑", "titre": "Urgences et maison : les bons réflexes", "propose": False,
  "sous": "Appeler les secours, le monoxyde, la canicule et le grand froid.",
  # les diapos vrai/faux et réflexes reprennent déjà l’odeur, les maux de tête, le chauffage d’appoint, la chaudière, etc. :
  # les exercices prennent les autres questions
  "exercices": {"p18": ["urgences-appel"],
                "p12": [{"module": "urgences-co", "q": [5, 6, 7]}],
                "p20": [{"module": "urgences-canicule", "q": [0, 6, 7]}],
                "p16": [{"module": "urgences-froid", "q": [0, 1, 4]}]},
  "titres": {"p1": "Urgences et maison", "qrjeu_ch": "Rejouez chez vous !"}, "alt": {}, "videos": {}},
]

ECARTER = {"UNIS-CITÉ", "APPEL ENTRANT", "BANQUE X", "MON FILS", "ENTREPRISE", "POLICE", "ARNACŒUR", "ASSISTANT IA", "VIDÉO SPONSORISÉE"}

def _garder(t):
    s = t.strip()
    if not s or s in ECARTER: return False
    if s.replace(' ', '').isdigit(): return False
    return any(c.isalpha() for c in s)

def _titre(textes):
    for t in textes:
        s = ' '.join(t.split())
        if 4 <= len(s) <= 70 and s.upper() != s or s in ('MISE EN SITUATION',):
            if s != 'MISE EN SITUATION': return s
    return ' '.join(textes[0].split())[:70] if textes else ''

# Durée en atelier collectif (lecture à voix haute, vote, réponse, échange) : plus long qu'en solo.
def minutes_groupe(m, q=None):
    t = m['type']
    if t == 'quiz':
        qs = [m['questions'][k] for k in q] if q else m['questions'][:m.get('tirage') or len(m['questions'])]
        return round(sum(1.5 + (1 if x.get('action') else 0) + (0.5 if x.get('indices') else 0) for x in qs))
    if t == 'simulation': return round(1 + len(m['simu']['etapes']) * 0.8)
    if t == 'chat': return round(1.5 * len(m['tours'][:m.get('tirage') or len(m['tours'])]))
    return 4  # salon, ordre

NOTES_TYPE = {
    'quiz': "• Pour chaque question : lire le message à voix haute, laisser 20 secondes pour réfléchir, puis faire voter à main levée. • Toucher la réponse de la majorité, puis « Montrer la réponse », et commenter l’explication. • Mission loupe : faire montrer les indices du doigt, puis les toucher. • Facultatif : « Compter les mains levées » garde une trace anonyme du résultat.",
    'simulation': "• À chaque étape : lire la situation, demander « Qu’est-ce que vous feriez ? », faire voter, puis toucher le choix du groupe. • Une mauvaise réponse affiche l’explication : on en parle, puis on réessaie. • « Étape suivante » quand tout le monde a compris.",
    'chat': "• Lire la situation, faire choisir à main levée la meilleure phrase à écrire à l’IA, puis toucher celle de la majorité. • Commenter la réponse de l’IA avant de passer à la suite.",
    'salon': "• Laisser le groupe chercher : chacun montre du doigt, puis on touche les dangers un par un. • « Un indice » aide si le groupe bloque.",
    'ordre': "• Demander « Quelle est la première étape ? », toucher la réponse du groupe, puis « Et ensuite ? » jusqu’à la fin. • Faire mimer les gestes avec les mains si le groupe le veut bien.",
}

# Questions posées au début et à la fin de chaque diaporama : on compare les mains levées avant / après.
# « bonne » : numéro de la bonne réponse (0 = A). Jamais montrée au début, montrée à la fin.
SONDAGES = {
 "arnaques": [
  {"stat": "Banque demande un code", "texte": "Votre « banque » vous appelle pour une opération suspecte et vous demande le code reçu par SMS. Que faites-vous ?",
   "choix": ["Je donne le code pour bloquer l’opération", "Je raccroche et j’appelle ma banque au numéro habituel", "Je demande son nom au conseiller, puis je donne le code"], "bonne": 1},
  {"stat": "SMS colis à payer", "texte": "Un SMS dit : « Votre colis est bloqué, payez 1,99 euro de frais de livraison. » C’est…",
   "choix": ["Une arnaque", "Normal, les frais de livraison existent", "Ça dépend du transporteur"], "bonne": 0},
  {"stat": "Délai démarchage à domicile", "texte": "Un vendeur à domicile vous a fait signer un contrat. Combien de temps avez-vous pour changer d’avis ?",
   "choix": ["Aucun délai : c’est signé", "24 heures", "14 jours"], "bonne": 2},
 ],
 "chutes": [
  {"stat": "Se lever du lit", "texte": "Au réveil, pour se lever sans risque, il faut…",
   "choix": ["Se lever d’un coup pour ne pas perdre de temps", "S’asseoir quelques instants au bord du lit, puis se lever", "Se lever dans le noir pour ne pas réveiller la maison"], "bonne": 1},
  {"stat": "Se relever après une chute", "texte": "Après une chute, si vous n’êtes pas blessé, pour vous relever il faut d’abord…",
   "choix": ["Se redresser d’un coup", "S’accrocher à une chaise à roulettes", "Se tourner sur le côté, puis se mettre à quatre pattes"], "bonne": 2},
  {"stat": "Numéro personne tombée", "texte": "Une personne est tombée et ne peut pas se relever. Quel numéro appeler ?",
   "choix": ["Le 15 ou le 112", "Le 17", "Le 3646"], "bonne": 0},
 ],
 "ia": [
  {"stat": "IA a toujours raison", "texte": "Une intelligence artificielle comme ChatGPT a toujours raison.",
   "choix": ["Vrai", "Faux"], "bonne": 1},
  {"stat": "Voix du petit-fils demande argent", "texte": "Au téléphone, la voix de votre petit-fils vous demande de l’argent en urgence. Que faites-vous ?",
   "choix": ["Je raccroche et je le rappelle sur son numéro habituel", "J’envoie l’argent vite", "Je lui demande pourquoi, puis j’envoie l’argent"], "bonne": 0},
  {"stat": "Carte bancaire à une IA", "texte": "Peut-on donner son numéro de carte bancaire ou ses mots de passe à une IA ?",
   "choix": ["Non, jamais", "Oui, si c’est un site connu"], "bonne": 0},
 ],
 "urgences": [
  {"stat": "Numéro SAMU", "texte": "Pour une urgence médicale (un malaise, une douleur dans la poitrine), j’appelle…",
   "choix": ["Le 17", "Le 15", "Le 3919"], "bonne": 1},
  {"stat": "Odeur du monoxyde", "texte": "Le monoxyde de carbone, échappé d’un chauffage mal réglé, a une odeur qui prévient du danger.",
   "choix": ["Vrai", "Faux"], "bonne": 1},
  {"stat": "Canicule : quand boire", "texte": "Quand il fait très chaud, il faut boire…",
   "choix": ["Souvent, même sans avoir soif", "Seulement quand on a soif", "Surtout un verre de vin frais"], "bonne": 0},
 ],
}
LETTRES = "ABCD"

def module_sondage(deck):
    """Le « module » des questions de départ et d'arrivée d'un diaporama (une page, deux phases)."""
    return {"id": "sondage-" + deck['id'], "titre": "Questions de départ et d’arrivée", "emoji": "🙋", "type": "sondage",
            "duree": "3 min", "intro": "3 questions, à main levée. On les pose au début et à la fin, pour voir tout ce que le groupe a appris.",
            "deck": deck['id'], "questions": SONDAGES[deck['id']]}

def _sondage(deck, phase):
    qs = SONDAGES[deck['id']]
    bonnes = ', '.join(f"question {k + 1} : {LETTRES[q['bonne']]}" for k, q in enumerate(qs))
    if phase == 'avant':
        titre, notes = "Questions de départ", ("QUESTIONS DE DÉPART (3 min)\n• Lire chaque question et ses réponses, puis faire lever la main pour la réponse que chacun pense juste."
            "\n• Ne pas donner la réponse : on la découvrira pendant l’atelier.\n• Compter les mains levées pour la bonne réponse (" + bonnes + "), et le nombre de participants."
            "\n• Les mêmes questions reviennent à la fin : le site compare les résultats.")
        intro = "Avant de commencer : 3 questions, à main levée. Pas de panique, on n’attend pas les bonnes réponses !"
    else:
        titre, notes = "Questions d’arrivée", ("QUESTIONS D’ARRIVÉE (3 min)\n• Mêmes questions qu’au début : faire lever la main, compter les mains pour la bonne réponse (" + bonnes + ")."
            "\n• Toucher « Montrer la réponse » : le site affiche le résultat d’avant et celui de maintenant.\n• À la fin, le tableau compare tout : de quoi féliciter le groupe !")
        intro = "Les mêmes 3 questions qu’au début. Voyons tout ce que vous avez appris !"
    return {"type": "exercice", "module": "sondage-" + deck['id'], "params": "&phase=" + phase, "titre": titre, "emoji": "🙋",
            "duree": "Environ 3 min en groupe", "minutes": 3, "intro": intro, "notes": notes, "parties": ["À vous de jouer !", titre, intro]}

def charger(deck, modules_par_id):
    src = json.load(open(os.path.join(R, 'outils', 'diapos', deck['id'] + '.json')))
    out = []
    masquer = set(deck.get('masquer', []))
    for d in src['diapos']:
        if d['masquee']: continue
        ex = deck['exercices'].get(d['id'], [])
        if d['id'] in masquer:
            for e in ex: out.append(_exercice(e, modules_par_id))
            continue
        if d['id'] in deck.get('films', {}):
            v = deck['films'][d['id']]
            item = {"type": "film", "src": v['src'], "poster": v['poster'], "pause": v.get('pause'), "titre": v['titre'], "texte": v['texte'],
                    "notes": v['notes'].replace(' • ', '\n• '), "papier": f"diapos/{deck['id']}/{d['n']:02d}.webp", "parties": [v['titre'], v['texte']]}
            item['minutes'] = minutes_diapo(deck, {"notes": v['notes']})
        elif d['video']:
            v = deck['videos'][d['video']['id']]
            item = {"type": "video", "titre": v['titre'], "texte": v['texte'], "notes": d['notes']}
            if d['video']['source'] == 'YOUTUBE': item['youtube'] = d['video']['id']
            if v.get('youtube'): item['youtube'] = v['youtube']
            if v.get('lien'): item['lien'] = v['lien']; item['lienTexte'] = v['lien_texte']
            if not item.get('youtube') and not item.get('lien'):
                item['texte'] += ' Elle n’est pas publiée sur ce site.'
            if item.get('lien') and not item.get('youtube'):
                item['texte'] += ' La vidéo s’ouvre sur le site de l’Institut, dans un nouvel onglet.'
            item['parties'] = [item['titre'], item['texte']]
            item['minutes'] = minutes_diapo(deck, d)
        else:
            textes = deck['alt'].get(d['id']) or [t for t in d['textes'] if _garder(t)]
            parties = [' '.join(t.split()) for t in textes]
            titre = (deck['titres'].get(d['id']) or _titre(parties)).rstrip('.')
            item = {"type": "image", "src": f"diapos/{deck['id']}/{d['n']:02d}.webp", "titre": titre,
                    "parties": parties, "notes": d['notes'], "minutes": minutes_diapo(deck, d)}
        out.append(item)
        for e in ex: out.append(_exercice(e, modules_par_id))
    if deck['id'] in SONDAGES:
        out.insert(1, _sondage(deck, 'avant'))           # juste après la diapo de titre
        out.insert(len(out) - 1, _sondage(deck, 'apres'))  # juste avant la dernière diapo
    return out

def _exercice(e, modules_par_id):
    e = {"module": e} if isinstance(e, str) else e
    m = modules_par_id[e['module']]
    mn = minutes_groupe(m, e.get('q'))
    n = len(e['q']) if e.get('q') else None
    entete = f"EXERCICE EN GROUPE : {m['titre'].upper()} (environ {mn} min{', ' + str(n) + ' questions' if n else ''})"
    notes = e.get('notes') or (entete + " • Toucher « Commencer l’exercice » (en mode présentateur : « Lancer l’exercice sur l’écran projeté »). " + NOTES_TYPE[m['type']])
    if m['type'] == 'quiz' and not any(x.get('indices') for x in ([m['questions'][k] for k in e['q']] if e.get('q') else m['questions'])):
        notes = notes.replace(' • Mission loupe : faire montrer les indices du doigt, puis les toucher.', '')
    notes = notes.replace(' • ', '\n• ').replace(') • ', ')\n• ')
    item = {"type": "exercice", "module": e['module'], "titre": m['titre'], "emoji": m['emoji'], "duree": f"Environ {mn} min en groupe",
            "minutes": mn, "intro": m['intro'], "notes": notes, "parties": ["À vous de jouer !", m['titre'], m['intro']]}
    if e.get('q'): item['questions'] = e['q']
    return item


def minutes_diapo(deck, d):
    """Durée prévue d'une diapo : celle écrite dans les notes « (2 min) », sinon celle de la liste, sinon 2 minutes."""
    import re
    m = re.search(r'\((\d+)\s*(?:à\s*(\d+))?\s*min', d.get('notes') or '')
    if m: return (int(m.group(1)) + int(m.group(2) or m.group(1))) / 2
    if d['id'] in deck.get('durees', {}): return deck['durees'][d['id']]
    return 2

def duree_atelier(deck, modules_par_id):
    """Minutes prévues pour tout le diaporama projeté en atelier, exercices en groupe compris."""
    src = json.load(open(os.path.join(R, 'outils', 'diapos', deck['id'] + '.json')))
    masquer = set(deck.get('masquer', []))
    diapos = sum(minutes_diapo(deck, d) for d in src['diapos'] if not d['masquee'] and d['id'] not in masquer)
    exos = sum(x['minutes'] for x in charger(deck, modules_par_id) if x['type'] == 'exercice')
    return diapos, exos

def en_heures(mn):
    mn = int(5 * round(mn / 5))
    h, r = divmod(mn, 60)
    return f"{h} h {r:02d}" if h and r else (f"{h} h" if h else f"{r} min")

def proposes():
    """Diaporamas proposés aux partenaires et listés sur le site (sans ceux marqués « propose »: False)."""
    return [d for d in DECKS if d.get('propose', True)]
