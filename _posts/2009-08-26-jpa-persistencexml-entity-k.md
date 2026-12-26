---
layout: post
title: JPA persistence.xml entity-k
date: '2009-08-26'
author: Viczián István
tags:
- Java
- Architektúra
- Egyéb nyelvek
description: Mikor kell az entitásokat a persistence.xml állományban a class tagek között felsorolni?

---

Amennyiben a webes alkalmazásunk nem a WAR, hanem egy, a lib-ben lévő
JAR entitásait akarja elérni, azokat elegendő a persistence.xml-ben a
&lt;class&gt; tag-ek között felsorolni.

Ezt háromszor érdemes használni:

-   Az entitásaink más JAR-ban vannak
-   Az entitásaink közül valamennyit ki akarunk hagyni, lsd.
    exclude-unlisted-classes
-   Java SE esetén, ha másképp nem működik az automatikus keresés

