# JTechlog blog

A JTechLog blog és a hozzá tartozó oldalak forrása. GitHub Pages, Jekyll static site generatort használja.

viczian.istvan a gmail-en

## Poszt sablon

```
---
layout: post
title: Példa cím
date: '2018-10-29'
author: Viczián István
tags:
- JTechLog
- Blog
description: Rövid összefoglaló, ez jelenik meg pl. a Facebookon. Max. 108 - 110 karakter.
image: /artifacts/posts/pelda/og.png
last_modified_at: '2023-10-10'
---

A tag-ek a következő értékeket vehetik fel:

- Java
- Spring
- Architektúra
- Tesztelés
- Adatkezelés
- DevOps
- Biztonság
- Egyéb nyelvek
- Hardver és labor
- Módszertan
- Szakmai élet

Bevezetés, mely az első oldalon, valamint az RSS-ben jelenik meg.

<!-- more -->

<img src="/img.png" alt="Kép leírása" width="750" height="400" />

<a href="/artifacts/posts/slug/img.png" class="glightbox"><img src="/artifacts/posts/slug/img_750.png" alt="Kép leírása" width="750" height="400" /></a>

```java
public class HelloWorld {

}
```

## Méretek

A fő div 856 pixel.

Jelenleg 99 karakter fér ki a forráskódból.

Az OG kép mérete 1200 × 630 pixel.

LinkedIn-re javasolt kép 1200 × 1200 pixel.

### Képek

A képek beszúrása úgy történik, hogy amennyiben a fő div-nél keskenyebb,
Markdown formátumban beszúrható.

Amennyiben szélesebb, át kell méretezni a következő
paranccsal:

    convert -resize 750x img.png img_750.png

Majd a fenti módon html taggel szúrandó be, mert akkor a böngésző nem visz át
a nagyobb képre, hanem a GLightbox nyitja meg.

### Sortörés kötőjelnél

Ha nem akarjuk, hogy megtörje a sort egy kötőjelnél, akkor a CSS `nowrap` értéket használjuk,
pl. ``<span style="white-space: nowrap;">`Premain-Class`</span>``
