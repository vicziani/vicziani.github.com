---
layout: post
title: JavaMail API
date: '2009-08-29'
author: Viczián István
tags:
- Java
- Egyéb nyelvek
description: Hogyan mozgassunk át üzenetet egy másik mappába a JavaMail API-val?

---

A JavaMail API 1.4.2-ben nincs metódus üzenet átmozgatására az egyik
folder-ből a másikba, helyette használandó a másolás, majd törlés:

folder.copyMessages

message.setFlag(Flags.Flag.DELETED,true);

Vigyázat, a POP3 csak az INBOX mappát ismeri, ott nem lehet ilyent.
