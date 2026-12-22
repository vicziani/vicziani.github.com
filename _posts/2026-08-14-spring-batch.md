---
layout: post
title: Kötegelt feldolgozás Spring Batch használatával
date: "2026-07-12"
author: Viczián István
description: A Spring Batch egy Spring alapú keretrendszer kötegelt feldolgozásra.
tags:
- Java
- Spring
- Adatkezelés
---

A nagyvállalati tranzakciós rendszerek párhuzamosan több felhasználót szolgálnak
ki, gyors válaszidővel rendelkeznek, és viszonylag kevés adaton dolgoznak.
Ezzel szemben vannak olyan alkalmazások, melyek nagy mennyiségű adatot mozgatnak meg,
nem igényelnek felhasználói beavatkozást és viszonylag ritkán, de ütemezetten futnak.
Ilyen pl. a pénzügyi, kontrolling, megrendeléskezelés területeken gyakori napi zárások.
Ezek a batch jellegű alkalmazások, melyek tipikusan több adatforrásból
olvasnak (fájl, adatbázis, stb.), több célba írnak. Általában jól definiálható
lépésekből állnak.

A Spring Batch egy olyan keretrendszer, mely segítségével ilyen batch folyamatokat lehet
megvalósítani. Implementál több batch tervezési mintát, és tartalmaz sok újrafelhasználható
komponenst.

A témáról készítettem egy 
*[Kötegelt feldolgozás Spring Batch használatával](https://www.training360.com/kepzes/java-spr-batch)* című, 
több mint 140 videóból álló képzést, összesen 7,5 órányi anyaggal. Itt most ennek egy részletét nézheted meg.

<div class="video-container">
<iframe src="https://www.youtube.com/embed/6voBOQUoT_I?si=MjfKNrKGhJzuSHpm" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>

A leggyakrabban chunk oriented processing és a pipline mintát használjuk.
Ez azt jelenti, hogy az adatok nem egyesével és nem egyben, hanem ún.
chunkokban, azaz kötegekben kerülnek feldolgozásra, valamint az adat
jól definiált lépéseken és komponenseken megy keresztül. A Spring Batch
alapfogalma a Job, mely Stepekből, azaz lépésekből áll. Chunk-alapú
feldolgozás esetén egy lépésen belül a folyamatot az ItemReader indítja az adatok
beolvasásával, majd következhet nulla vagy több ItemProcessor, és az adatokat
az ItemWriter írja ki.

{% include github-callout.html url="https://github.com/vicziani/jtechlog-spring-batch" %}

<!-- more -->

Nézzünk egy példát megrendeléseket tartalmazó CSV fájl adatbázisba töltésére.

A Spring Batch rendkívül sok forrás és célt támogat, pl.:

- File
- Adatbázis (JDBC SQL, JDBC stored procedure, JPA, Spring Data JPA, Mongo)
- XML, JSON, AVRO
- LDIF (LDAP)
- Email (küldés)
- JMS, AMQP, Kafka    
- Custom ItemReader/ItemWriter is implementálható

A megrendeléseket tartalmazó fájl felépítése a következő:

```text
customer_id,product_id,date,quantity
1,1,2026-06-08,2
2,2,2026-06-08,1
3,3,2026-06-08,5
4,4,2026-06-08,3
5,5,2026-06-08,4
```

A sorokhoz létrehozok egy rekordot.

```java
public record Order(long customerId, long productId, LocalDate date, int quantity) {
}
```

Egy `@Configuration` annotációval ellátott osztályba létrehozom
az `ItemReader`-t, mely beolvassa a szöveges állományt, ehhez a
`FlatFileItemReader`-t használom.

```java
@Configuration(proxyBeanMethods = false)
@RequiredArgsConstructor
public class JobConfiguration {


    @Bean
    public ItemReader<Order> itemReader() {
        DefaultConversionService conversionService = new DefaultConversionService();
        conversionService.addConverter(new StringToLocalDateConverter());
        return new FlatFileItemReaderBuilder<Order>()
                .name("ordersItemReader")
                .resource(new FileSystemResource("./input/orders.csv"))
                .linesToSkip(1)
                .delimited()
                .names("customerId", "productId", "date", "quantity")
                .fieldSetMapper(new RecordFieldSetMapper<>(Order.class, conversionService))
                .build();
    }

}
```

A `ConversionService`-re azért van szükség, mert a dátumot
`String` típusból `LocalDate` típusra konvertálom.

Következő az `ItemProcessor`.

```java
// JobConfiguration

@Bean
public ItemProcessor<Order, Order> itemProcessor() {
    return item -> item;
}
```

Egy processor a következő műveletek elvégzésére képes:

* Transzformáció
* Ellenőrzés
* Szűrés, ha `null` értéket ad vissza
* Enrichment, ha plusz adatokkal egészíti ki az elemet

Majd következik az `ItemWriter`.

```java
// JobConfiguration

@Bean
public ItemWriter<Order> itemWriter(DataSource dataSource) {
    return new JdbcBatchItemWriterBuilder<Order>()
            .dataSource(dataSource)
            .sql("insert into orders(customer_id, product_id, order_date, quantity) values (:customerId, :productId, :date, :quantity)")
            .beanMapped()
            .build();
}
```

Majd ezekből felépítjem a Step-et.

```java
// JobConfiguration
private final JobRepository jobRepository;

private final PlatformTransactionManager transactionManager;


@Bean
public Step step(ItemReader<Order> itemReader,
                    ItemProcessor<Order, Order> itemProcessor,
                    ItemWriter<Order> itemWriter) {
    return new StepBuilder("loadOrdersStep", jobRepository)
            .<Order, Order>chunk(10)
            .transactionManager(transactionManager)
            .reader(itemReader)
            .processor(itemProcessor)
            .writer(itemWriter)
            .build();
}
```

És létrehozok egy Jobot, mely egy Stepből áll.

```java
@Bean
public Job job(Step step) {
    return new JobBuilder("loadOrdersJob", jobRepository)
            .start(step)
            .build();
}
```

És már futtatható is az alkalmazás.

A Spring Batch támogatja a validációt, akár Bean Validation
használatával. Hibás elem esetén be lehet állítani
skip-et, hogy átugorja, valamint retry-t, hogy újra próbálkozzon.
Ha a teljes job leáll, újra lehet indítani. Támogatja a 
skálázhatóságot akár több szál indításával, akár 
elosztott, hálózaton kommunikáló JVM-ek használatával. Az adatokat
partíciókra lehet bontani, és ezeket külön szálakon, vagy
process-ekben feldolgozni.
Működéséről metrikákat és trace-t biztosít.

A Spring Batch nem tartalmaz ütemezőt, azt nekünk kell kiválasztani.
Ez lehet Linux operációs rendszerben cron, Kubernetes clusteren
CronJob resource, vagy alkalmazáson belül Quartz vagy JobRunr.

