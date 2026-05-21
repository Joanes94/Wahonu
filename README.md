# 🛒 Wahonù — SaaS E-commerce Afrique-first

> L'Afrique commerce ensemble.

## 🌍 L'application

Wahonù est une plateforme e-commerce pensée pour l'Afrique, qui connecte vendeurs et clients autour de boutiques locales. Elle propose une expérience simple, rapide et adaptée aux réalités du commerce africain, avec un back-office vendeur et un espace administrateur.

## ✨ Fonctionnalités clés

- **Authentification & profils** (clients, vendeurs, admin)
- **Gestion des boutiques** (création, mise à jour, branding)
- **Catalogue produits** (publication, édition, suppression)
- **Parcours client** (consultation, détails produit)
- **Espace vendeur** (gestion produits, commandes, messages)
- **Administration** (gestion utilisateurs, boutiques, supervision)

## 🧰 Technologies utilisées

- **Backend** : Node.js, Express.js
- **Base de données** : PostgreSQL ( NeonDB), Cloudinary (stockage des médias)
- **Socket temps réel** : Socket.IO
- **Frontend** : React, Vite

## 🗺️ Phases du projet

**Phase 1 — Auth, Boutiques, Produits (terminée)**
Cette phase met en place les fondations de l’application : création de comptes, authentification sécurisée, profils utilisateurs, création et gestion des boutiques, ainsi que le catalogue produits (création, édition, suppression et consultation publique).

**Phase 2 — Commandes (en préparation)**
Ajout du panier, du passage de commande, paiement avec les méthodes de paiements locaux et du suivi des statuts. L’objectif est de couvrir tout le parcours d’achat côté client et les flux de validation côté vendeur.

**Phase 3 — Messagerie temps réel (en préparation)**
Mise en place d’un système de discussion instantanée entre clients et vendeurs via Socket.IO, avec notifications et suivi des messages non lus.

**Phase 4 — Notifications & optimisations (en préparation)**
Ajout de notifications multi-canaux (in-app, email), optimisation des performances, amélioration UX et consolidation des outils d’administration.
