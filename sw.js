/* Service worker : le site marche aussi sans internet (pages déjà visitées et voix déjà écoutées).
   © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction interdite sans autorisation écrite. */
var VERSION = 'jp-e4bb90b6cd';
var COQUILLE = ["./","m-arnaques-sms.html","m-arnaques-tel.html","m-arnaques-banque.html","m-arnaques-codes.html","m-arnaques-qr.html","m-arnaques-sentiments.html","m-arnaques-sante.html","m-chutes-salon.html","m-chutes-relever.html","m-chutes-vf.html","m-ia-discussion.html","m-ia-vf.html","m-ia-voix.html","m-demarches-sites.html","m-demarches-gratuit.html","m-achats-annonces.html","m-messageries-whatsapp.html","m-motsdepasse-vf.html","m-demarchage-droits.html","m-demarchage-faux-agents.html","m-gestes-33700.html","m-gestes-bloquer.html","m-gestes-site.html","m-gestes-alerte.html","m-gestes-majs.html","m-gestes-franceconnect.html","m-urgences-appel.html","m-urgences-co.html","m-urgences-canicule.html","m-urgences-froid.html","m-sondage-arnaques.html","m-sondage-chutes.html","m-sondage-ia.html","m-sondage-urgences.html","arnaques.html","chutes.html","ia.html","demarches.html","achats.html","messageries.html","motsdepasse.html","demarchage.html","gestes.html","urgences.html","index.html","atelier.html","organiser.html","agenda.html","volontaires.html","gerer.html","avis.html","diplomes.html","diapo-arnaques.html","diapo-chutes.html","diapo-ia.html","diapo-urgences.html","deroule-arnaques.html","deroule-chutes.html","deroule-ia.html","deroule-urgences.html","diaporamas.html","numeros.html","ar.html","pt.html","tr.html","accessibilite.html","droits.html","style.min.css","textes.js","app.min.js","agenda.min.js","trad.min.js","qdj.json","manifest.webmanifest","fonts/atkinson-hyperlegible-latin-400-normal.woff2","fonts/atkinson-hyperlegible-latin-700-normal.woff2","img/unis-cite.png","img/service-civique.png","img/icone-192.png","img/icone-512.png","fonts/opendyslexic-latin-400-normal.woff2","fonts/opendyslexic-latin-700-normal.woff2"];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(COQUILLE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSION && k !== 'jp-audio' && k !== 'jp-atelier'; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.indexOf('/audio/') !== -1) {
    e.respondWith(caches.open('jp-audio').then(function (c) {
      return c.match(req).then(function (r) { return r || fetch(req).then(function (res) { if (res.ok) c.put(req, res.clone()); return res; }); });
    }));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) { var copie = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copie); }); return res; })
      .catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (r) {
    var reseau = fetch(req).then(function (res) { if (res.ok) { var copie = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copie); }); } return res; });
    return r || reseau;
  }));
});
