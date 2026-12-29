# AVW Clubscherm

Online CMS: https://narrowcasting.avwatletiek.nl/
Tv: https://narrowcasting.avwatletiek.nl/tv/

## Huidige hosting

GitHub Pages verzorgt de website en tv-speler. De API en database blijven bij Cloudflare Workers en D1, zonder R2. Afbeeldinguploads zijn lokaal en online gekoppeld aan Cloudinary. De online database bevat migraties 0001 t/m 0004. Bestaande online afbeeldingen zijn naar Cloudinary overgezet met behoud van hun mediaverwijzingen. De vier bestaande berichten en vier mediabestanden zijn overgenomen. Het beheerderswachtwoord staat als Cloudflare-secret ADMIN_PASSWORD. Het lokale wachtwoord staat in het genegeerde bestand .dev.vars; deel dit niet.

De mediabibliotheek ondersteunt Cloudinary-afbeeldingen (JPG, PNG, WebP, maximaal 8 MB). Uploads worden maximaal 1920 pixels en als WebP opgeslagen. Bestanden die nog in berichten worden gebruikt, kunnen niet worden verwijderd. Meegeleverde bestanden blijven beschikbaar en kunnen bij een publicatie verwijderd worden. Nieuwe video-uploads zijn nog niet ondersteund. R2 is niet geactiveerd.

## Ontwikkelen en publiceren

Node.js 22 of nieuwer. Voer npm install uit, daarna npm run db:local en npm run dev. De lokale database is gescheiden van D1 online. Zet ADMIN_PASSWORD in .dev.vars voor lokaal beheer. Online wordt dit secret via wrangler secret put ADMIN_PASSWORD ingesteld.

Controles: npm run check en npm test. De integratietest is node tests/api.integration.mjs en gebruikt de lokale server. Met TEST_ORIGIN kan de online server worden getest; de test maakt eigen tijdelijke berichten aan en ruimt ze op.

Elke push naar main publiceert automatisch de website via .github/workflows/pages.yml, na TypeScript-controle en unit tests. Het Pages-artifact bevat alleen public/ plus de tv-route en CNAME. Het subdomein narrowcasting verwijst bij TransIP met een CNAME naar cgpvdg.github.io. GitHub Pages gebruikt narrowcasting.avwatletiek.nl als custom domain en verzorgt HTTPS.

Backendwijzigingen publiceren: npm run deploy (Cloudflare). Deze backendpublicatie gebeurt vooralsnog lokaal; hiervoor staat geen Cloudflare API-token in GitHub. Databasemigraties: npm run db:remote. De ID in wrangler.jsonc verwijst naar de bestaande productie-database. Voer geen nieuwe databasecreatie uit bij een gewone update. Exportbestanden met inhoud staan in .wrangler/export en worden niet ingecheckt. Het script scripts/export-local.mjs is bedoeld voor een eenmalige export vanuit een oudere lokale versie met uploads, niet voor de huidige vaste bibliotheek.

## Tv-speler

Gebruik een apart normaal Edge-profiel, open /tv en druk F11. Geen InPrivate/kioskmodus als blijvende offline-opslag gewenst is. Laat Windows Edge bij aanmelden openen en zet slaapstand uit tijdens openingstijden.

De speler haalt elke 15 seconden wijzigingen op. Binnen hetzelfde browserprofiel meldt het CMS wijzigingen ook direct. Activiteiten hebben een datum zonder tijd en blijven de gehele dag zichtbaar in Europe/Amsterdam. Sponsors rouleren onderaan. Video is stil en gaat bij einde of fout verder, uiterlijk na vijf minuten.

De appbasis en gepubliceerde media worden lokaal opgeslagen na de eerste online laadsessie. Browseropslag kan worden gewist of vol raken. Test offlinewerking en herstart op de echte tv-pc. Offline-opslag vervangt geen back-up.

## Beheer en kosten

De toepassing gebruikt één gedeeld beheerderswachtwoord en sessies van 24 uur. Individuele accounts zijn nog niet aanwezig. Op het Pages-domein bewaart de browser de sessie in sessionStorage; de API staat alleen deze HTTPS-herkomst toe. Gepubliceerde inhoud en mediabestanden zijn publiek toegankelijk. Gebruik alleen media die publiek mogen worden getoond.

Workers en D1 gebruiken hun gratis quota. Er is geen betaald Workers-abonnement of R2-opslag geactiveerd. Het eigen subdomein is via TransIP aan GitHub Pages gekoppeld. De gratis diensten hebben gebruikslimieten.

Maak periodiek een D1-export met npx wrangler d1 export DB --remote --output backup.sql en bewaar de bronbestanden inclusief public/assets/library. Schermstatus/heartbeat en een back-upinterface zijn nog niet gebouwd.

## Paginalay-outs

Kies in het berichtformulier een Paginalay-out: standaard (content met agenda), fullscreen (alleen content), sponsors (Onze sponsors), content met NU.nl-nieuws, of content met Buienradar. Bestaande pagina’s gebruiken standaard. Sponsorlogo’s beheer je apart bij Sponsors; maak voor het overzicht een bericht met lay-out Sponsors. De boven- en onderbalk blijven zichtbaar behalve bij fullscreen.

NU.nl RSS wordt via /api/news opgehaald, met vijf minuten cache en een bewaarde kopie in de browser bij verbindingsproblemen. De weerkaart gebruikt de Buienradar-gadget voor Wieringerwerf (52.85083, 5.02639); hiervoor is internet nodig. Deze uitbreiding gebruikt migratie 0002_page_layout.sql; die is lokaal en online uitgevoerd.

Extra lay-outs: Nieuws toont links het uitgelichte RSS-item (foto en samenvatting indien beschikbaar), rechts de koppen; elke tien seconden schuift de selectie door. De standaard paginaduur is 100 seconden. Weer toont alleen de gecentreerde Buienradar-widget in het inhoudsvlak. Beide houden de boven- en onderbalk. Deze lay-outs zijn ook online gepubliceerd.

## Cloudinary instellen

Zet CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY en CLOUDINARY_API_SECRET in .dev.vars (zie .dev.vars.example). Start de ontwikkelserver opnieuw na wijzigingen. De geheime sleutel blijft uitsluitend in de backend. De configuratie-API geeft alleen terug of uploads zijn ingesteld.

Voor online publicatie: voer migraties 0002 en 0003 uit via npm run db:remote, stel de drie waarden afzonderlijk in via npx wrangler secret put NAAM en publiceer de code. Deel de sleutel niet via chat of broncode. De Cloudinary-integratietest gebruikt een tijdelijk testplaatje, levert het via /media/id, controleert gekoppelde media en verwijdert het testbestand weer. REQUIRE_CLOUDINARY=1 laat de test falen wanneer accountgegevens ontbreken.

De nieuwe versie is gepubliceerd op het bestaande workers.dev-adres en online getest op inloggen, berichten opslaan, alle paginalay-outs, Cloudinary-upload en verwijderen, NU.nl RSS en de vijfdaagse weersverwachting. De bestaande online inhoud is behouden; lokale beheerdata wordt niet automatisch gesynchroniseerd met productie. Er is vooraf een productieback-up gemaakt onder .wrangler/export (niet ingecheckt).
