---
layout: post
title: Windows7 telepítése VirtualBoxon
date: '2012-05-10'
author: Viczián István
tags:
- Hardver és labor
- Egyéb nyelvek
description: Nem működik a hálózat a VirtualBoxban futó Windows 7-en? A hálózati kártya típusa a megoldás.

---

A hálózat nem akart működni NAT módban, mert a Windows7-en nem
telepítődött a hálózati kártya driver. A megoldás, hogy át kell állítani
a hálózati kártyát Intel PRO/1000 MT Desktop (82540EM) kártyára. Ezt
csak úgy lehet, ha le van állítva a virtuális gép, mert különben szürke,
read-only.

<img src="/artifacts/posts/2012-05-10-windows7-telepitese-virtualboxon/windows7_virtualbox.png" alt="Windows7 telepítése VirtualBoxon" width="668" height="473" />
