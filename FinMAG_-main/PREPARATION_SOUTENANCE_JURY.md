# Preparation soutenance technique - FinMAG

Ce document sert de fiche de defense face a un jury technique. Il repond aux questions probables en reliant chaque choix au code du projet.

## 1. Modele du data warehouse

Le data warehouse FinMAG utilise principalement un modele en etoile, avec plusieurs tables de faits reliees a des tables de dimensions. Le schema est defini dans `etl/ddl.py`.

Tables de faits :
- `FAIT_LIGNES_VENTE` : lignes de vente et d'achat, avec quantite, prix, montant HT/TTC, remise, cout, piece document.
- `FAIT_REGLEMENTS` : paiements clients/fournisseurs, echeances, etat regle/non regle, delai de paiement, banque, mode de reglement.
- `FAIT_ECRITURES` : table de faits multi-grain pour ecritures comptables, TVA, mouvements de caisse et stock.

Dimensions principales :
- `DIM_DATE` : calendrier analytique, jour, mois, trimestre, semestre, annee, semaine, weekend.
- `DIM_CLIENT` : client, segment, ville/gouvernorat, collaborateur, encours, solde, CA, delais.
- `DIM_ARTICLE` : article, famille, fournisseur, prix achat, suivi stock.
- `DIM_FAMILLE` : hierarchie produit.
- `DIM_FOURNISSEUR`, `DIM_BANQUE`, `DIM_MODE_REGLEMENT`, `DIM_DEPOT`, `DIM_CAISSE`, `DIM_JOURNAL`, `DIM_SEGMENT`, `DIM_VILLE`, `DIM_TYPE_MVT_CAISSE`.

Phrase a dire au jury :
> J'ai choisi un modele en etoile parce qu'il facilite les analyses BI : les faits contiennent les mesures, les dimensions portent les axes d'analyse. Dans mon cas, j'ai plusieurs faits car je dois analyser les ventes, les reglements, la comptabilite, la caisse et le stock.

Point important :
- `FAIT_ECRITURES` est multi-grain. La colonne `grain` distingue plusieurs natures de donnees :
  - grain 1 : ecritures comptables,
  - grain 2 : TVA,
  - grain 3 : mouvements de caisse,
  - grain 4 : stock snapshot.

Ou dans le code :
- Schema SQL : `etl/ddl.py`
- Construction du pipeline : `etl/pipeline.py`
- Chargement des tables : `etl/load.py`

## 2. Les KPI : role et localisation dans le code

### KPI ventes / dashboard general

Endpoint principal : `dashboard/backend/api/queries.py`, fonction `get_dashboard_kpis`, route `/api/dashboard/kpis`.

KPI :
- `CA Total` : somme des montants HT des ventes (`SUM(DL_MontantHT)`) sur `FAIT_LIGNES_VENTE`.
- `Evolution CA N-1` : comparaison du CA de l'annee courante avec l'annee precedente.
- `Nombre de commandes` : comptage distinct des pieces de vente.
- `Clients actifs` : nombre de clients distincts ayant achete.
- `Marge brute` : `DL_MontantHT - (DL_Qte * DL_CMUP)`.
- `Taux de recouvrement` : `encaissements / (encaissements + impayes)`.

Affichage frontend :
- `dashboard/frontend/src/routes/index.jsx`
- Composants : `KPICard`, `ChartCard`

### KPI tresorerie / recouvrement

Endpoints :
- `/api/tresorerie/summary`
- `/api/tresorerie/aging`

KPI :
- Encaissements clients.
- Creances impayees.
- Delai moyen de paiement.
- Taux de recouvrement.
- Aging des creances par anciennete : 0-30j, 31-60j, 61-90j, >90j.

Code :
- Backend : `dashboard/backend/api/queries.py`
- Frontend : `dashboard/frontend/src/routes/comptabilite.jsx`

### KPI stock / produit

Endpoint :
- `/api/produits/articles`

KPI :
- Stock disponible.
- Valeur de stock.
- DSI : nombre de jours de stock disponible.
- Rotation stock : vitesse de sortie des articles.
- Ratio de tension stock.
- Rupture ou alerte stock.

Calculs post-load :
- `etl/pipeline.py`, section post-load avec `dsi_sql` et `kpi_sql`.

Affichage :
- `dashboard/frontend/src/routes/index.jsx`, graphique "Rotation des stocks par article".

### KPI finance / banque / caisse

Endpoints :
- `/api/caisse/caisses`
- `/api/caisse/flux-daily`
- `/api/caisse/mouvements-by-type`
- `/api/banque/rapprochement`
- `/api/banque/rapprochement-breakdown`

KPI :
- Solde total de caisse.
- Flux debit / credit journalier.
- Solde cumule.
- Repartition des mouvements par nature.
- Taux de rapprochement bancaire.
- Bordereaux par banque et par mode de paiement.

Affichage :
- `dashboard/frontend/src/routes/finance.jsx`

### KPI fiscalite / controle

Endpoints :
- `/api/fiscalite/kpis`
- `/api/fiscalite/tva-by-month`
- `/api/fiscalite/anomalies`

KPI :
- TVA collectee.
- TVA deductible.
- Solde net TVA.
- Taux d'equilibre Debit/Credit.
- Nombre d'anomalies comptables.
- Score d'anomalie par ecriture.

Code :
- Backend : `dashboard/backend/api/queries.py`
- Frontend : `dashboard/frontend/src/routes/comptabilite.jsx`

Phrase a dire au jury :
> Les KPI ne sont pas seulement affiches dans le frontend. Ils sont calcules cote backend a partir du data warehouse, avec des jointures entre faits et dimensions. Le frontend consomme ces resultats via des endpoints FastAPI.

## 3. Securite dans le code

Il y a plusieurs niveaux de securite ou de controle, mais il faut etre precise : l'application contient de la securite technique de base et de la tracabilite, mais pas encore une authentification backend forte de type JWT/roles serveur.

### 3.1 Variables d'environnement

Les chaines de connexion ne sont pas ecrites directement dans le code. Elles sont chargees depuis `.env`.

Code :
- `etl/config.py`
- `dashboard/backend/config.py`

Exemples :
- `DW_CONN`
- `MAG_CONN`
- `GRT_CONN`

Phrase a dire :
> Les informations sensibles comme les connexions base de donnees sont externalisees dans `.env`. Cela evite de les hardcoder dans le code source.

### 3.2 Connexion SQL via SQLAlchemy et parametres

Les requetes utilisent SQLAlchemy `text()` avec des parametres nommes (`:year`, `:month`, etc.). Cela reduit le risque d'injection SQL pour les valeurs de filtre.

Code :
- Fonctions `_rows`, `_row`, `_build_filters_ventes`, `_build_filters_reglements`, `_build_filters_ecritures` dans `dashboard/backend/api/queries.py`.

Attention a dire correctement :
> Les valeurs utilisateur sont passees via des parametres SQLAlchemy. Pour les fragments SQL dynamiques, je limite la construction aux filtres attendus et aux alias controles dans le code.

### 3.3 CORS controle par environnement

Dans `dashboard/backend/api/queries.py`, le CORS est ouvert en mode developpement, mais en production il exige `CORS_ALLOW_ORIGINS`.

Code :
- `APP_ENV`
- `DEV_MODE`
- `CORS_ALLOW_ORIGINS`
- `CORSMiddleware`

Phrase a dire :
> En developpement, le CORS est ouvert pour faciliter les tests. En production, les origines autorisees doivent etre configurees, sinon l'application refuse de demarrer.

### 3.4 Protection frontend

Le frontend possede une protection de navigation :
- `dashboard/frontend/src/store/useAuth.js`
- `dashboard/frontend/src/components/auth/ProtectedRoute.jsx`
- `dashboard/frontend/src/routes/login.jsx`

Le store `useAuth` garde un etat `isAuthenticated` avec Zustand persist. `ProtectedRoute` redirige vers `/login` si l'utilisateur n'est pas authentifie.

Point tres important face au jury :
> Cette protection est une protection d'interface, pas une securite backend complete. Pour une mise en production, il faudrait ajouter une authentification serveur avec JWT/session, roles, expiration, et verification sur chaque endpoint.

### 3.5 Audit ETL et verrouillage

L'audit enregistre le statut des executions ETL :
- `RUNNING`
- `SUCCESS`
- `FAILED`
- duree d'execution
- message d'erreur

Code :
- `etl/utils/audit.py`
- `dashboard/backend/utils/audit.py`
- Table `ETL_AUDIT` dans `etl/ddl.py`

La version backend de l'audit contient aussi un verrou SQL Server (`sp_getapplock`) pour eviter deux executions ETL concurrentes.

Phrase a dire :
> L'audit permet de savoir quand le pipeline a tourne, combien de temps il a pris et s'il a echoue. Le verrou evite les conflits si deux utilisateurs lancent l'ETL en meme temps.

### 3.6 Verrous applicatifs ETL / ML

Dans l'API :
- `_ETL_RUN_LOCK` evite deux lancements ETL simultanes.

Dans le ML :
- `_ML_RUN_LOCK` evite deux entrainements simultanes.

Code :
- `dashboard/backend/api/queries.py`
- `dashboard/backend/ml/runner.py`

## 4. ETL

### 4.1 Types de transformations realisees

Les transformations sont dans :
- `etl/transform.py`
- `etl/pipeline.py`

Transformations principales :

1. Transformation calendrier
- Conversion des dates.
- Ajout jour, mois, trimestre, semestre, annee, semaine.
- Detection weekend.
- Creation de l'exercice.
- Fonction : `transform_dim_date`.

2. Nettoyage et normalisation
- Normalisation texte : trim + uppercase via `_clean_text_code`.
- Normalisation comptes bancaires : suppression des caracteres non numeriques via `_clean_bank_account`.
- Conversion numerique avec `pd.to_numeric`.
- Conversion date avec `pd.to_datetime`.

3. Dedoublonnage
- `drop_duplicates` sur les cles metier : client, article, famille, banque, mode reglement, etc.

4. Mapping cles naturelles vers cles techniques
- Fonction `_build_lookup`.
- Exemple : `CT_Num_code -> id_client`, `AR_Ref_code -> id_article`, `date_val -> id_date`.

5. Enrichissement dimensionnel
- Client enrichi par segment, collaborateur, ville/gouvernorat.
- Article enrichi par famille et fournisseur.
- Caisse enrichie par journal/depot.
- Reglements enrichis par banque, mode reglement, client/fournisseur.

6. Calculs metier
- Delai reel de paiement : `RT_Date - DO_Date`.
- Ecart delai : `delai_reel_jours - RT_NbJour`.
- Bucket impaye : 0-30j, 31-60j, 61-90j, >90j.
- DSI stock.
- Ratio tension.
- Rupture stock.

7. Fusion multi-sources
- Les donnees viennent de MAG et GRT.
- Exemple : fusion clients MAG/GRT, banques MAG/GRT, reglements clients/fournisseurs.

### 4.2 Packages ETL utilises

Packages Python :
- `pandas` : manipulation de DataFrames, nettoyage, conversion, jointures.
- `SQLAlchemy` : connexion base de donnees et execution SQL.
- `python-dotenv` : chargement des variables `.env`.
- `pyodbc` indirectement via les chaines SQL Server `mssql+pyodbc`.
- `hashlib` : generation d'un hash deterministe pour certaines cles.
- `datetime`, `os`, `re` : dates, variables d'environnement, regex.

Fichiers :
- `etl/extract.py`
- `etl/transform.py`
- `etl/load.py`
- `etl/pipeline.py`
- `etl/config.py`

Remarque :
> `requirements.txt` contient FastAPI, SQLAlchemy, python-dotenv, uvicorn, etc. Le code ML/ETL utilise aussi pandas, numpy, statsmodels et prophet : pour une livraison finale, il faut verifier que ces dependances sont bien installees ou ajoutees au fichier requirements.

### 4.3 Cle artificielle : oui ou non ?

Oui, le projet utilise des cles artificielles / cles de substitution.

Preuve :
- Dans `etl/ddl.py`, les dimensions ont des colonnes `id_* INT IDENTITY(1,1) PRIMARY KEY`.
- Exemples : `id_client`, `id_article`, `id_date`, `id_banque`, `id_famille`.

Role :
- La cle metier peut changer ou etre longue (`CT_Num`, `AR_Ref`, code banque).
- La cle artificielle est stable, numerique, plus performante pour les jointures.
- Les faits stockent les `id_*` au lieu de stocker seulement les codes metier.

Cas particulier :
- `DO_Piece_hash` est genere avec `hash_key` dans `etl/config.py`, puis utilise dans `etl/pipeline.py`. C'est un hash deterministe de la piece document, utile pour compter/distincter les commandes sans exposer directement la piece originale.

Phrase a dire :
> Oui, j'ai utilise des cles artificielles. Les cles naturelles restent dans les dimensions pour le lien metier, mais les faits utilisent les identifiants techniques pour les jointures analytiques.

### 4.4 Composants utilises pour le filtrage des donnees

Filtrage backend :
- `_build_filters_ventes`
- `_build_filters_reglements`
- `_build_filters_ecritures`
- `_build_filters_bordereaux`

Code :
- `dashboard/backend/api/queries.py`

Filtres :
- annee,
- trimestre,
- mois,
- segment,
- famille,
- depot,
- banque,
- mode de reglement.

Filtrage frontend :
- `dashboard/frontend/src/store/useFilters.js` : etat global des filtres.
- `dashboard/frontend/src/components/dashboard/FiltersBar.jsx` : selecteurs annee/trimestre.
- `dashboard/frontend/src/lib/api.js` : ajoute automatiquement les filtres aux appels API.

Phrase a dire :
> Le filtrage est applique a deux niveaux : le frontend garde l'etat des filtres, et le backend transforme ces filtres en clauses SQL parametrees. Cela evite de filtrer uniquement cote navigateur.

## 5. Comment suivre le chiffre d'affaires ?

Le CA est suivi principalement a partir de `FAIT_LIGNES_VENTE`.

Formule :
- CA HT = `SUM(DL_MontantHT)`
- Filtre ventes : `DO_Domaine = 0`
- Periode : jointure avec `DIM_DATE`
- Analyse par famille : jointure avec `DIM_ARTICLE` puis `DIM_FAMILLE`
- Analyse par segment : jointure avec `DIM_CLIENT` puis `DIM_SEGMENT`

Endpoints :
- `/api/dashboard/kpis` : CA total et croissance.
- `/api/ventes/ca-by-month` : evolution mensuelle du CA reel et N-1.
- `/api/ventes/top-familles` : familles qui generent le plus de CA.
- `/api/produits/articles` : CA par article, marge, rotation.
- `/api/ml/forecast-ca` : prevision du CA futur.

Frontend :
- `dashboard/frontend/src/routes/index.jsx`
- `dashboard/frontend/src/routes/predictions.jsx`

Phrase a dire :
> Pour suivre le CA, je pars de la table de faits ventes, je l'analyse par date, client, segment, article et famille. Ensuite je compare le CA mensuel avec N-1 et je le prolonge avec le module de prevision ML.

## 6. Comment optimiser le chiffre d'affaires ?

Le dashboard permet d'identifier plusieurs leviers :

1. Prioriser les familles rentables
- Utiliser `top-familles` pour voir les familles qui generent le plus de CA.
- Croiser avec marge brute pour eviter de pousser seulement du volume non rentable.

2. Traiter les ruptures et stocks faibles
- Utiliser DSI, rotation et ratio de tension.
- Les articles a forte rotation et stock faible doivent etre reapprovisionnes en priorite.

3. Reduire les impayes
- Suivre le taux de recouvrement et l'aging.
- Les clients >90j doivent etre relances.
- Un meilleur recouvrement ameliore la tresorerie, donc la capacite de reapprovisionnement.

4. Segmenter les clients
- Analyser le CA par segment client.
- Adapter les actions commerciales selon segment, famille et historique d'achat.

5. Anticiper avec le ML
- Utiliser la prevision CA pour anticiper la demande.
- Comparer ARIMA, SARIMA et Prophet selon MAE/MAPE.

Phrase a dire :
> Optimiser le CA ne veut pas seulement dire vendre plus. Il faut vendre les bons produits, eviter les ruptures, suivre les familles rentables, reduire les impayes et anticiper la demande avec la prevision.

## 7. ML

### 7.1 Pourquoi ces algorithmes ?

Le module ML prevoit le chiffre d'affaires mensuel. Il est dans :
- `dashboard/backend/ml/ca_forecast.py`
- `dashboard/backend/ml/runner.py`

Algorithmes :

1. ARIMA
- Bon modele de base pour les series temporelles.
- Capture tendance et dependance aux valeurs passees.
- Adapte quand la serie n'a pas une saisonnalite tres forte.
- Le code selectionne automatiquement l'ordre avec le critere AIC.

2. SARIMA
- Extension saisonniere d'ARIMA.
- Utile car le CA peut varier selon les mois, saisons, periodes commerciales.
- Le code cherche aussi les meilleurs ordres avec AIC.

3. Prophet
- Modele robuste pour series temporelles business.
- Gere tendance, saisonnalite, changements de tendance et donnees manquantes.
- Le code choisit un mode de saisonnalite additif ou multiplicatif selon la force saisonniere.

Pourquoi comparer plusieurs modeles ?
> Parce que le comportement du CA n'est pas connu a l'avance. ARIMA sert de base statistique, SARIMA capture la saisonnalite, Prophet donne une approche plus flexible. Je compare les modeles avec MAE et MAPE pour justifier le meilleur resultat.

### 7.2 Mesures de validation

Mesures :
- MAE : erreur absolue moyenne.
- MAPE : pourcentage d'erreur moyen.

Code :
- `_validate_model`
- `_evaluate`
- Table `ML_KPI05_CA_FORECAST`

Affichage :
- `dashboard/frontend/src/routes/predictions.jsx`

### 7.3 Bibliotheques ML utilisees

Dans `dashboard/backend/ml/ca_forecast.py` :
- `pandas` : manipulation historique mensuel.
- `numpy` : calculs numeriques, tendance, fallback.
- `statsmodels` : ARIMA et SARIMAX.
- `prophet` : modele Prophet.
- `SQLAlchemy` : lecture/ecriture dans le data warehouse.

### 7.4 Automatisation ML

Outils :
- FastAPI endpoints :
  - `/api/ml/run`
  - `/api/ml/status`
  - `/api/ml/forecast-ca`
- Runner ML :
  - `dashboard/backend/ml/runner.py`
- Thread background :
  - `threading.Thread`
- Verrou :
  - `_ML_RUN_LOCK`

Etapes :
1. L'utilisateur lance le reentrainement depuis l'interface predictions.
2. Le frontend appelle `/api/ml/run`.
3. Le backend demarre `run_all_background`.
4. Le runner execute `ca_forecast.run()`.
5. Le modele charge l'historique CA depuis `FAIT_LIGNES_VENTE`.
6. Il entraine ARIMA, SARIMA, Prophet.
7. Il calcule MAE/MAPE.
8. Il sauvegarde les previsions dans `ML_KPI05_CA_FORECAST`.
9. Le frontend lit `/api/ml/forecast-ca` pour afficher la courbe.

## 8. Pourquoi ces graphes ?

Les graphes sont construits avec Recharts.

Bibliotheque :
- `recharts`

Fichiers :
- `dashboard/frontend/src/routes/index.jsx`
- `dashboard/frontend/src/routes/finance.jsx`
- `dashboard/frontend/src/routes/comptabilite.jsx`
- `dashboard/frontend/src/routes/predictions.jsx`

Justification des graphes :

1. Area chart CA mensuel
- Montre l'evolution dans le temps.
- Permet la comparaison CA reel vs N-1.
- Adapte aux tendances et variations mensuelles.

2. Bar chart top familles
- Classe les familles par contribution au CA.
- Facilite la priorisation commerciale.

3. Scatter chart rotation stock
- Compare rotation, CA et valeur stock.
- Permet d'identifier articles stars, articles lents et stock immobilise.

4. Stacked bar aging creances
- Montre le risque client par anciennete.
- Les creances >90j sont visibles rapidement.

5. Composed chart TVA
- Combine barres et lignes pour TVA collectee, deductible et solde net.
- Utile pour comparer plusieurs mesures fiscales sur la meme periode.

6. Line chart taux rapprochement bancaire
- Suit l'evolution d'un taux dans le temps.
- Permet de voir si le processus bancaire s'ameliore.

7. Area chart prevision ML
- Montre CA reel, prevision et bornes haute/basse.
- Permet au jury de voir l'incertitude, pas seulement une valeur predite.

Phrase a dire :
> J'ai choisi les graphes selon la nature de la question metier : courbe pour evolution temporelle, barres pour classement, scatter pour relation entre plusieurs variables, stacked bar pour decomposition, et zone de prevision pour visualiser l'incertitude.

## 9. Automatisation generale du projet

Oui, le projet utilise de l'automatisation.

### ETL automatise

Code :
- `etl/pipeline.py`
- `dashboard/backend/api/queries.py`, endpoint `/api/etl/run`

Etapes :
1. Creation/verification de la base DW.
2. Creation des tables si necessaire.
3. Extraction MAG/GRT.
4. Transformations pandas.
5. Chargement dimensions.
6. Construction des lookups.
7. Chargement faits.
8. Calculs post-load.
9. Audit du statut.
10. Lancement ML apres ETL dans `_run_etl_background`.

### API automatisee

Outil :
- FastAPI

Role :
- Exposer les KPI via des endpoints.
- Lancer ETL et ML.
- Donner le statut ETL/ML.

### Frontend automatise

Outils :
- React
- TanStack Router
- Zustand
- Recharts
- Vite

Role :
- Les filtres sont propages automatiquement aux appels API.
- Les ressources sont chargees via `useApiResource`.
- La page predictions rafraichit le statut ML pendant l'entrainement.

### Scripts disponibles

Dans `dashboard/frontend/package.json` :
- `npm run dev` : lance le frontend.
- `npm run api` : lance l'API FastAPI.
- `npm run etl` : lance le pipeline ETL.
- `npm run build` : build frontend.
- `npm run lint` : lint frontend.

## 10. Questions pieges et reponses courtes

### Est-ce un vrai modele en etoile ?

Oui, car les faits sont separes des dimensions et les analyses passent par les dimensions. Il y a aussi une table de faits multi-grain, donc on peut dire : modele en etoile multi-faits avec une table multi-grain pour la partie ecritures/stock/caisse.

### Pourquoi ne pas tout garder dans les tables sources ?

Les sources Sage/MAG/GRT sont operationnelles. Le data warehouse reorganise les donnees pour l'analyse, l'historisation, les KPI, les jointures propres et les performances BI.

### Pourquoi utiliser des cles artificielles ?

Pour eviter de dependre uniquement des codes metier, faciliter les jointures, garder des identifiants numeriques stables et normaliser les donnees multi-sources.

### Est-ce que l'authentification est suffisante pour production ?

Non. Le projet contient une protection frontend, de l'audit, des variables d'environnement, du CORS configurable et des verrous. Pour une production complete, il faut ajouter une vraie authentification backend avec JWT/session, roles et controle d'acces par endpoint.

### Comment prouver que les KPI ne sont pas statiques ?

Les KPI sont calcules par requetes SQL dans `dashboard/backend/api/queries.py` et consommes via `dashboard/frontend/src/lib/api.js`. Les filtres sont envoyes en query params et appliques cote backend.

### Pourquoi ARIMA, SARIMA, Prophet ?

Parce que ce sont trois approches complementaires de prevision temporelle : ARIMA pour tendance/statistique classique, SARIMA pour saisonnalite, Prophet pour series business avec changements de tendance. Je les compare avec MAE/MAPE.

### Comment gerer une execution ETL concurrente ?

Le backend utilise un verrou `_ETL_RUN_LOCK`, et le module audit backend peut utiliser `sp_getapplock` SQL Server. Cela evite deux chargements simultanes qui pourraient corrompre les donnees.

### Quelle est la limite actuelle du projet ?

Les principales limites sont :
- authentification backend a renforcer,
- dependances ML a verifier dans `requirements.txt`,
- tests automatises a completer,
- passage production CORS/JWT/roles/logging centralise.

## 11. Mini pitch final

> FinMAG transforme des donnees operationnelles MAG/GRT en data warehouse analytique. Le modele repose sur des dimensions et plusieurs tables de faits pour analyser ventes, reglements, comptabilite, caisse et stock. Les KPI sont calcules cote backend via FastAPI et SQLAlchemy, puis visualises dans React avec Recharts. L'ETL automatise l'extraction, le nettoyage, le mapping des cles, le chargement et l'audit. Le module ML prevoit le chiffre d'affaires avec ARIMA, SARIMA et Prophet, puis compare les resultats avec MAE/MAPE. Le projet contient de la tracabilite et des controles techniques, et la prochaine etape production serait de renforcer l'authentification backend.
