---
layout: post
title: Oracle distinct vagy union b/clob esetén
date: '2010-09-14'
author: Viczián István
tags:
- Adatkezelés
- Egyéb nyelvek
description: Mit tegyünk, ha az Oracle hibát jelez, mert distinct vagy union mellett clob mezőt is lekérdezünk?

---

Abban akár distinct, akár union műveletet akarunk használni úgy, hogy az
eredményhalmazban b/clob van, a következő hibaüzenetet kapjuk:

    inconsistent datatypes: expected - got CLOB

Ilyenkor valami kerülőmegoldást kell alkalmaznunk. Persze karakterré
konvertálhatjuk a clob-ot, pl. a to\_char függvénnyel, de ekkor az első
4000 karakterét fogja venni. Jobb megoldás, ha a distinct műveletet egy
belső select-ben végezzük el, és ennek eredménye alapján a külső
select-ben lekérdezzük az összes mezőt, a b/clob-ot is beleértve.
