---
layout: post
title: Jelszó generálás
date: '2009-10-18'
author: Viczián István
tags:
- Egyéb nyelvek
- Módszertan
description: Nyolc karakter hosszú, véletlenszerű jelszó generálása Linux parancssorban.

---

Hogyan generáljunk magunknak nyolc karakter hosszú jelszót Linux
parancssorban?

```shell
openssl rand -base64 20 | tr -d '/' | cut -c1-8
```