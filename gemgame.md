---
layout: default
title: Gem Game játék
description: Gem Game, Java ügyességi és logikai játék
last_modified_at: '2026-12-25'
---

# Gem Game

A Gem Game egy egyszerű ügyességi és logikai játék, melynek célja minél több pont
elérése. Pontokat az alsó táblák betelítésével lehet szerezni. A
játéktéren elhelyezkedő objektumok a nagy felső tábla, illetve a négy
kis alsó tábla. A nagy tábla folyamatosan, egyre gyorsabban, telik meg
új oszlopokkal, és ha ez betelt, akkor a játéknak vége van. A felső
tábláról eltüntetni oszlopokat az alsó kis táblák egyikébe lehet, melyek
közül az aktuálisat a középső kis tábla mutatja, illetve a jelzőtáblák
közül az sötétebb. Váltani a kis jelzőtáblákra való kattintással lehet.
Tehát ha a "lyuk" fölötti oszlopra kattintasz, akkor az lecsúszik az
alsó kis tábla megfelelő oszlopába, és annyi pontot kapsz, ahány színes
kis négyzet volt a leejtett oszlopban. A szürke négyzettel jelzett
rublikák nem változnak, míg a színes négyzettel jelzett rublikák
színessé válnak az alsó táblában.

Az alsó táblák megtöltését segítik, hogy a felső táblát jobbra-balra
mozgatni lehet, ha a nagy tábla melletti nyilakra klikkelünk. Az alsó
táblát is lehet mozgatni jobbra-balra, ha a kis tábla és a jelzők
közötti nyilakra klikkelünk. Illetve forgathatjuk is, ha rá klikkelünk.
Ha egy kis alsó tábla azonos színű négyzetekkel betelik, akkor az üressé
fog válni. Minden 50. pont után nőni fog az új oszlopok érkezési
sebessége.

## Irányítás billentyűzettel

* `←` `→`: a kiválasztott kis tábla mozgatása
* `↑`: forgatás
* `Shift` + `←` `→`: a nagy tábla mozgatása
* `↓` vagy `Szóköz`: ejtés
* `1`–`4`: kis tábla kiválasztása (bal felső, jobb felső, bal alsó, jobb alsó),
  a numerikus billentyűzeten is

Vesztés után `Enter`, `Szóköz` vagy kattintás indít új játékot.

**A játék JavaScript verziója itt játszható!**

<canvas id="game" class="img-fluid d-block mx-auto mb-4" width="600" height="200" aria-label="Falling Gems játéktábla"></canvas>

A játék letölthető 
[jar fájlként](https://github.com/vicziani/jtechlog-gem-game/releases/download/2.0.0/jtechlog-gem-game-2.0.0.jar)
is, és a `java -jar jtechlog-gem-game-2.0.0.jar` paranccsal futtatható.
A forráskódja elérhető a
[GitHub-on.](https://github.com/vicziani/jtechlog-gem-game)

<script defer src="assets/gem-game/gem-game.js"></script>