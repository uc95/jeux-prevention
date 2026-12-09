# -*- coding: utf-8 -*-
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
  # exercice(s) placé(s) juste APRÈS la diapo indiquée
  "exercices": {"h246b68c1d1af4dec_9_104": ["arnaques-banque"], "h7f0fdb309edcf0e6_1_22": ["arnaques-tel"],
                "h148948e76e8e00c7_22_0": ["demarchage-droits"], "h6831eb120a414a4_9_38": ["arnaques-sms"],
                "h54041c88af1352d_0_0": ["arnaques-sentiments"], "h148948e76e8e00c7_0_11": ["demarchage-faux-agents"],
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
  "exercices": {"p6": ["chutes-salon"], "p12": ["chutes-vf"], "p17": ["chutes-relever"], "p18": ["urgences-appel"]},
  "titres": {"p1": "Prévention des chutes"}, "alt": {}, "videos": {}},
 {"id": "ia", "theme": "ia", "emoji": "🤖", "titre": "L’intelligence artificielle : mode d’emploi",
  "sous": "À quoi ça sert, et les pièges à éviter.",
  "exercices": {"p10": ["ia-discussion"], "p13": ["ia-vf"], "p17": ["ia-voix"]},
  "titres": {"p1": "L’intelligence artificielle"}, "alt": {}, "videos": {}},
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

def charger(deck, modules_par_id):
    src = json.load(open(os.path.join(R, 'outils', 'diapos', deck['id'] + '.json')))
    out = []
    for d in src['diapos']:
        if d['masquee']: continue
        if d['video']:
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
        else:
            textes = deck['alt'].get(d['id']) or [t for t in d['textes'] if _garder(t)]
            parties = [' '.join(t.split()) for t in textes]
            titre = (deck['titres'].get(d['id']) or _titre(parties)).rstrip('.')
            item = {"type": "image", "src": f"diapos/{deck['id']}/{d['n']:02d}.webp", "titre": titre,
                    "parties": parties, "notes": d['notes']}
        out.append(item)
        for mid in deck['exercices'].get(d['id'], []):
            m = modules_par_id[mid]
            out.append({"type": "exercice", "module": mid, "titre": m['titre'], "emoji": m['emoji'], "duree": m['duree'],
                        "intro": m['intro'], "parties": ["À vous de jouer !", m['titre'], m['intro']]})
    return out
