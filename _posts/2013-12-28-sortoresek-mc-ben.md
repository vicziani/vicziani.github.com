---
layout: post
title: Sortörések MC-ben
date: '2013-12-28'
author: Viczián István
tags:
- Egyéb nyelvek
- Módszertan
description: Elcsúszó sorok beillesztéskor a Midnight Commander szerkesztőjében, és a megoldás.

---

Linuxon nagyon szeretem a Midnight Commandert (MC), ugyanúgy, ahogy
Windowson a Far Managert. (Mivel gyakran használok parancssort ez
utóbbiban is.) Azonban van olyan, mikor távoli terminállal SSH-n
jelentkezem be, a szerkesztőjébe másolt többsoros szövegek teljesen
elcsúsznak, minden sor elejét behúzza.

Erre a megoldás
[itt](https://mail.gnome.org/archives/mc/2010-February/msg00017.html).
Az Options/General menüben a "Return does autoindent" mellől ki kell
venni a bejelölést.
