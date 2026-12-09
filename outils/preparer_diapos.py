# -*- coding: utf-8 -*-
# © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
"""Prépare un diaporama Google Slides pour le site.

Usage : python3 outils/preparer_diapos.py <id> <export.pdf> <lecture_api.json>

- <export.pdf> : le diaporama exporté en PDF depuis Google Slides (Fichier > Télécharger > PDF).
- <lecture_api.json> : la lecture de l'API Google Slides (textes, notes, vidéos, diapos masquées).

Écrit diapos/<id>/NN.webp (une image par diapo, 1600 px de large) et outils/diapos/<id>.json
(textes, notes de l'animateur, vidéos). Les PDF et la lecture de l'API ne sont pas gardés dans le dépôt.
"""
import json, os, subprocess, sys, tempfile, glob
from PIL import Image, ImageDraw, ImageFont

MENTION = "© Unis-Cité Val-d’Oise – reproduction interdite sans autorisation"
def marquer(im):
    """Petite mention de droits d'auteur en bas à droite de chaque diapo publiée sur le site."""
    im = im.convert('RGB'); w, h = im.size
    try: police = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', max(12, w // 110))
    except OSError: police = ImageFont.load_default()
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = d.textbbox((0, 0), MENTION, font=police)
    x, y = w - (x1 - x0) - w // 80, h - (y1 - y0) - h // 60
    d.text((x, y), MENTION, font=police, fill=(70, 70, 70), stroke_width=2, stroke_fill=(255, 255, 255))
    return im

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def textes(el):
    out = []
    def t(obj):
        return ''.join(te.get('textRun', {}).get('content', '') for te in obj.get('text', {}).get('textElements', [])).strip()
    if 'shape' in el:
        s = t(el['shape'])
        if s: out.append(s)
    for c in el.get('elementGroup', {}).get('children', []): out += textes(c)
    for r in el.get('table', {}).get('tableRows', []):
        for c in r.get('tableCells', []):
            s = t(c)
            if s: out.append(s)
    return out

def main(ident, pdf, api):
    raw = open(api).read()
    d = json.loads(raw[raw.index('{'):])
    d = d.get('content', d)
    diapos = []
    for n, s in enumerate(d['slides'], 1):
        els = s.get('pageElements', [])
        vid = next((e['video'] for e in els if 'video' in e), None)
        notes = [x for e in s.get('slideProperties', {}).get('notesPage', {}).get('pageElements', []) for x in textes(e)]
        diapos.append({"n": n, "id": s['objectId'], "masquee": bool(s.get('slideProperties', {}).get('isSkipped')),
                       "textes": [x for e in els for x in textes(e)], "notes": '\n'.join(notes).strip(),
                       "video": {"source": vid.get('source'), "id": vid.get('id')} if vid else None})
    dossier = os.path.join(R, 'diapos', ident)
    os.makedirs(dossier, exist_ok=True)
    for f in glob.glob(os.path.join(dossier, '*.webp')): os.remove(f)
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdftoppm', '-scale-to-x', '1600', '-scale-to-y', '900', '-png', pdf, os.path.join(tmp, 'p')], check=True, stderr=subprocess.DEVNULL)
        pages = sorted(glob.glob(os.path.join(tmp, 'p-*.png')))
        assert len(pages) == len(diapos), (len(pages), len(diapos))
        for dia, p in zip(diapos, pages):
            if dia['masquee'] or dia['video']: continue
            marquer(Image.open(p)).save(os.path.join(dossier, f"{dia['n']:02d}.webp"), 'WEBP', quality=80, method=6)
    os.makedirs(os.path.join(R, 'outils', 'diapos'), exist_ok=True)
    json.dump({"id": ident, "revision": d.get('revisionId'), "diapos": diapos},
              open(os.path.join(R, 'outils', 'diapos', ident + '.json'), 'w'), ensure_ascii=False, indent=1)
    print(ident, len(diapos), 'diapos,', len(glob.glob(os.path.join(dossier, '*.webp'))), 'images')

if __name__ == '__main__':
    main(*sys.argv[1:4])
