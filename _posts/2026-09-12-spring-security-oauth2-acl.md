---
layout: post
title: OAuth 2.0 szerepkörök és Domain Object Security
date: "2026-09-12"
author: Viczián István
description: Szerepkörök Keycloakban vagy az alkalmazásban? Cikkenkénti jogosultságkezelés Spring Securityvel.
tags:
- Java
- Spring
- Architektúra
- Biztonság
---

Amikor OAuth 2.0-t használunk, meg kell különböztetni az Authorization Servert,
ahol a hitelesítés történi, és a Resource Server, ami az erőforrásokat tartalmazza.

Példánkban a Keycloak lesz az Authorization Server, és egy Spring Security-t használó
Spring Boot alkalmazás lesz a Resource Server, REST API-val.

Kérdésként felmerülhet, hogy hol érdemes a szerepköröket tárolni és adminisztrálni. 
Logikus válasznak tűnik, hogy a Keycloakban, hiszen képes szerepköröket tárolni,
és felhasználókhoz, vagy akár csoportokhoz hozzárendelni. Sőt a szerepköröket
képes realm és client szinten is tárolni.

Ezzel azonban több probléma is van. Egyrészt a Keycloak rendszergazda, aki a felhasználókat
adminisztrálja, tudja-e, hogy egy adott client esetén milyen szerepköröket kell
kiosztania, és egyáltalán tudhatja-e. Másrészt fejlesztés közben amikor
új szerepköröket veszünk fel, azokat a Keycloakba is fel kell venni, és
a megfelelő felhasználókhoz is hozzá kell rendelni. Nem kettős adminisztráció ez?
Mivel az alkalmazásban definiáljuk a szerepköröket, nem annak a felelősségi köre
azokat kezelni is?

A másik probléma az ún. Domain Object Security (DOS), azaz a felhasználónak
milyen üzleti objektumra milyen jogosultsága van. Ezt gyakran Access-controll listtel (ACL)
szokták megvalósítani. Képzeljünk el például egy szerkesztőségi rendszert,
ahol a szerkesztőség tagjainak a különböző cikkekre különbőző jogosultságaik vannak,
pl. van amit szerkeszthetnek, de van amit csak megtekinthetnek. (Gyakori megoldás, hogy csak
a maguk által létrehozott cikkeket tudnak szerkeszteni, de mi a helyzet a főszerkesztővel?)
Az üzleti objektumok az alkalmazás futása közben dinamikusan jönnek létre.
Ezért ha a Keycloakot választanánk a hozzáférés kezelésre, ezeket az objektumokat
át kéne oda szinkronizálni. A kérdés megint az, hogy ez kinek a felelősségi köre.

A Spring Security is tartalmaz megoldás az ACL-re, melyet egy régebbi
[Spring Security ACL](/2010/07/11/spring-security-3-acl.html)
posztban részletezek. Ehhez azonban már nagyon rég nem nyúltak, elég nehézkes,
ritkán használt megoldás.

Ezekre a kérdésekre mutatok egy megoldást ebben a posztban.

{% include github-callout.html url="https://github.com/vicziani/jtechlog-spring-security-oauth2-acl" %}

A példában az előbb említett posztban is használt szerkesztőségi rendszert fogom használni,
ahol vannak cikkek ("article"), és be lehet állítani, hogy melyik felhasználónak
melyik cikkre milyen jogosultsága van.

<!-- more -->

A fentebb vázolt problémára egy kézenfekvő megoldás, hogyha a szerepkörök kezelését és
a Domain Object Security-t átvisszük az alkalmazásba, mert ott a helye, és a Keycloak
csak az azonosítást végzi. Itt azonban felmerül egy tyúk és a tojás probléma, azaz hogy
jön létre egy olyan felhasználó, aki később szerepkör hozzárendeléseket tud végezni.

Erre egy válasz lehet, hogy kétféle szerepkört különböztetünk meg. Pár darab,
magas szintű, ún. globális szerepkört, melyet a Keycloak kezel. Legyen ez
pl. az `articles_user` és a `articles_admin`. Mindkettő be tud jelentkezni
az alkalmazásba, de az utóbbi szerepköröket is tud ott adminisztrálni.

Valamint legyenek lokális szerepkörök, melyeket az alkalmazáson belül lehet definiálni,
és kezelése az alkalmazás felelősségi köre. Legyen ilyen a `local_create_article`
`local_read_article`. Az előbbi képes új cikket létrehozni, az utóbbi pedig
cikket olvasni.

De mi mondja meg, hogy melyik cikket? Itt lép be a Domain Object Security,
ami megint az alkalmazás felelősségi köre, és ugyan ACL-t fogunk használni,
de nem a Spring Security ACL megoldását, hanem annál egy sokkal egyszerűbb,
személyre szabott megoldást.

<img src="/artifacts/posts/2026-09-12-spring-security-oauth2-acl/spring-security-oauth2-acl.drawio.png" alt="Keycloak és az alkalmazás" width="282" height="472" />

## Globális és lokális szerepkörök beolvasása

Az implementáció során meg kell valósítanunk, hogy a felhasználó szerepkörei
a Keycloak által tárolt globális és az alkalmazás által tárolt lokális
szerepkörök összessége legyen. Valamint nagyon egyszerűen
lehessen ellenőrizni, hogy melyik felhasználónak melyik cikkre van jogosultsága,
lehetőleg a method security használatával, azaz annotációval lehessen definiálni.

Az szerepkörök összefésüléséhez egy saját `JwtGrantedAuthoritiesConverter`-t kell
írni, ami a JWT tokenből a szerepkörök kiolvasását végzi. Ehhez kell
még az adatbázisból is beolvasni az adatokat.

A `SecurityConfig` osztályban a `SecurityFilterChain`-nél konfigurálok
egy új `JwtGrantedAuthoritiesConverter`-t.

```java
.oauth2ResourceServer(conf -> conf.jwt(jwt -> jwt.jwtAuthenticationConverter(jwtAuthenticationConverter)));
```

És ezt a következőképp hozom létre:

```java
@Bean
public Converter<Jwt, AbstractAuthenticationToken> jwtAuthenticationConverter(LocalRoleDecorator localRoleDecorator) {
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setPrincipalClaimName("preferred_username");
    converter.setJwtGrantedAuthoritiesConverter(localRoleDecorator.decorate(new KeycloakRealmRoleConverter()));
    return converter;
}
```

A példában a `KeycloakRealmRoleConverter` olvassa ki a JWT-ből a globális szerepköröket, a `LocalRoleDecorator` osztály pedig
az adatbázisból a lokális szerepköröket. Több példában a kettő össze volt mosva, de szerintem jó gyakorlat a kettőt
külön osztályba szétválasztani.

A `LocalRoleDecorator` rendkívül egyszerű:

```java
@Component
@RequiredArgsConstructor 
public class LocalRoleDecorator {

    private final LocalRoleService localRoleService;

    public Converter<Jwt, Collection<GrantedAuthority>> decorate(Converter<Jwt, Collection<GrantedAuthority>> originalConverter) {
        return jwt -> {
            String userId = jwt.getClaimAsString("preferred_username");
            Collection<GrantedAuthority> authorities = new ArrayList<>(originalConverter.convert(jwt));
            authorities.addAll(localRoleService.getLocalRolesForUser(userId).stream().map(role -> (GrantedAuthority) (new SimpleGrantedAuthority("ROLE_" + role))).toList());
            return authorities;
        };
        
    }

}
```

Meghívja a `LocalRoleService` `getLocalRolesForUser()` metódusát, mely mögött egy JPA entity és Spring Data JPA repository áll, azaz adatbázisból olvassa be.

```java
@Entity 
@Getter @Setter 
public class LocalRole {
    
    @Id 
    @GeneratedValue(strategy = IDENTITY)
    private Long id;
    private String userId;
    private String role;
}
```

## Domain Object Security

A Domain Object Security-t saját service-zel valósítjuk meg. Létrehozunk egy `AclEntry` osztályt, mely tartalmazza, hogy melyik felhasználónak melyik cikkhez milyen jogosultsága van.

```java
public enum AccessType {

    READ, WRITE
}
```

```java
@Entity 
@Getter @Setter 
public class AclEntry {
    @Id 
    @GeneratedValue(strategy = GenerationType.IDENTITY) 
    private Long id;

    private String userId;

    private Long articleId;

    @Enumerated (EnumType.STRING)
    private AccessType accessType;

}
```

Ezek után egy ellenőrző metódus implementálása a `AclService` osztályban nem nagy kihívás.

```java
@Service 
@RequiredArgsConstructor 
@Slf4j 
public class AclService {

    private final AclEntryRepository aclEntryRepository;

    public boolean hasAccess(String userId, Long articleId, AccessType accessType) {
        Optional<AclEntry> entry = aclEntryRepository.findByUserIdAndArticleIdAndAccessType(userId, articleId, accessType);
        log.info("Checking access for userId={} articleId={} accessType={} result={}", userId, articleId, accessType, entry.isPresent());
        return entry.isPresent();
    }

}
```

Az `ArticleService`-ben a szerepköröket ellenőrizni és a Domain Object Security-t alkalmazni egyszerű
annotációkkal tudjuk. Ehhez a `SecurityConfig` osztályon van egy `@EnableMethodSecurity` annotáció,
és innentől a service metódusokon használható a `@PreAuthorize` annotáció.

Nézzük rendre a metódusokat!

```java
@PreAuthorize("hasRole('local_create_article')")
public ArticleDto saveArticle(ArticleDto article) {
    // ...
}

@PreAuthorize("hasRole('local_read_article') && @aclService.hasAccess(authentication.name, #id, T(app.acl.AccessType).READ)")
public ArticleDto findArticleById(Long id) {
    // ...
}
```

Míg a `saveArticle()` csak a szerepkört ellenőrzi, a `findArticleById()` meghívja az előbbi metódust annak ellenőrzésére,
hogy a felhasználónak van-e az adott cikkre jogosultsága. Nyilvánvaló, hogy ilyen ellenőrzés sokszor
lefuthat, ezért érdemes cache-t alkalmazni, ahogy a Spring Security ACL is teszi.

## Domain Object Security több object-re

Ha a `findAllArticles()` metódust akarjuk implementálni, akkor az egyik megoldás, hogy betöltjük
az összes cikket, és filtereljük azokat, amelyekre a felhasználónak nincs jogosultsága. Ez nem túl
hatékony megoldás, és a lapozással is hamar bajunk lesz. Ezért érdemes már az adatbázisból
csak azokat a cikkeket betölteni, amire a felhasználónak van jogosultsága. Ehhez viszont 
kell egy join, valamint a Spring Data JPA repository-ból hozzá kell férni a bejelentkezett
felhasználóhoz. Szerencsére egy egy új függőséggel könnyen megtehető.

```xml
<dependency>
    <groupId>org.springframework.security</groupId>
    <artifactId>spring-security-data</artifactId>
</dependency>
```

És a repository-ban a lekérdezés a következő.

```java
@Query ("SELECT a FROM Article a, AclEntry e WHERE a.id = e.articleId AND e.userId = ?#{authentication.name}")
List<Article> findAllToUser();
```

