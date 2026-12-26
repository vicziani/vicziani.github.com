---
layout: post
title: IBM WebSphere MQ licence
date: '2011-10-12'
author: Viczián István
tags:
- Egyéb nyelvek
- Hardver és labor
description: Hogyan alakítsuk az IBM WebSphere MQ próbaverzióját teljes értékűvé a licencfájl telepítésével?

---

Az IBM WebSphere MQ az IBM-től publikusan [letölthető
trial](https://www.ibm.com/products/mq) telepítőkészlete
semmiben nem különbözik a nem trial változattól. Nyugodtan
feltelepíthető, és upgrade-elhető, csupán egy licence fájlra van
szükségünk, melynek neve `amqpcert.lic`.

Ezt a következő paranccsal tudjuk telepíteni:

    setmqprd amqpcert.lic
