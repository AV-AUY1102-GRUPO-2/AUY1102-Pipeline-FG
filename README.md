# Evaluación Final Transversal · AUY1102 Ciclo de Vida del Software

**Integrantes:** Jose Yovera ([@joseyovera](https://github.com/joseyovera)) y Felipe ([@Felipexsi](https://github.com/Felipexsi))

**Repositorio:** [AV-AUY1102-GRUPO-2/AUY1102-Pipeline-FG](https://github.com/AV-AUY1102-GRUPO-2/AUY1102-Pipeline-FG) (público)

**Ruta del workflow:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

**Imagen publicada:** [joseyovera/auy1102-pipeline](https://hub.docker.com/r/joseyovera/auy1102-pipeline/tags)

**Versión en producción:** 1.3.1

**Documentos de apoyo:** [estrategia de ramas (BRANCHING.md)](BRANCHING.md), [registro de cambios (CHANGELOG.md)](CHANGELOG.md) y [wiki del proyecto](https://github.com/AV-AUY1102-GRUPO-2/AUY1102-Pipeline-FG/wiki)

**Evidencias:** carpeta [`evidencias/eft`](evidencias/eft). Cada captura aparece también dentro del paso que demuestra.

**Informes anteriores:** [EP2](INFORME.md) y [EP3](INFORME-EP3.md)

## Contenido

1. [Introducción](#introducción)
2. [Recorrido general del ciclo](#recorrido-general-del-ciclo)
3. [Parte 1 · Estrategia de ramas y versionado](#parte-1--estrategia-de-ramas-y-versionado)
4. [Parte 2 · Integración continua con GitHub Actions y Docker](#parte-2--integración-continua-con-github-actions-y-docker)
5. [Parte 3 · Calidad y seguridad en el pipeline](#parte-3--calidad-y-seguridad-en-el-pipeline)
6. [El pipeline falla, se corrige y vuelve a pasar](#el-pipeline-falla-se-corrige-y-vuelve-a-pasar)
7. [Parte 4 · Despliegue continuo](#parte-4--despliegue-continuo)
8. [Roles del equipo](#roles-del-equipo)
9. [Observaciones](#observaciones)
10. [Cómo ejecutarlo localmente](#cómo-ejecutarlo-localmente)
11. [Conclusión](#conclusión)

## Introducción

En la EP3 construimos un pipeline de integración continua. En cada cambio construía la imagen de Docker, ejecutaba las pruebas dentro del contenedor y revisaba el código con SonarCloud, Snyk, GitHub Advanced Security y Docker Scout. En esta evaluación final completamos el ciclo de vida del software:

- una estrategia de ramas con Git Flow, ramas protegidas y versionado semántico;
- un despliegue continuo con pruebas de aceptación sobre la imagen final;
- un entorno de producción que solo recibe una versión cuando una persona la aprueba.

Para demostrarlo no usamos ejemplos aislados: hicimos un ciclo real completo sobre este repositorio. Una funcionalidad nueva entró a develop desde una rama feature. Se preparó y desplegó la versión 1.3.0 desde una rama release. Después se encontró un error en producción y se corrigió con una rama hotfix, que generó la versión 1.3.1. En el camino también provocamos a propósito una falla en las pruebas: el pipeline bloqueó el cambio, lo corregimos y volvió a pasar. Esa demostración tiene su propia sección más abajo.

## Recorrido general del ciclo

El diagrama muestra el camino que recorre un cambio desde que se escribe hasta que llega a producción. Cada flecha que entra a develop o a main pasa por un Pull Request con los 8 controles del pipeline en verde. Las que entran a main necesitan, además, la aprobación de otro integrante.

```mermaid
flowchart LR
    F["feature/despliegue-continuo"] -->|"PR #42 + 8 controles"| D["develop"]
    D -->|"push"| S["staging<br>Docker Hub: develop"]
    D --> R["release/1.3.0"]
    R -->|"PR #43 + aprobación"| M["main"]
    M -->|"tag v1.3.0"| A["Pruebas de aceptación"]
    A --> P["Aprobación manual"]
    P --> PR["produccion<br>Docker Hub: 1.3.0 y latest"]
    M --> H["hotfix/1.3.1"]
    H -->|"PR #45 + aprobación"| M
    M -->|"PR #44 y #46<br>back-merge"| D
```

Según el evento que ocurre en el repositorio, el mismo workflow hace cosas distintas:

- **Pull Request hacia develop o hacia main:** corre todos los controles de calidad y seguridad. Si alguno falla, el merge queda bloqueado.
- **Push a develop**, que ocurre al hacer merge de un PR: corre los controles y, si todos pasan, publica la imagen en el entorno staging con la etiqueta `develop`.
- **Etiqueta de versión `vX.Y.Z`**, que se crea al publicar una Release: corre los controles, ejecuta las pruebas de aceptación sobre la imagen final y espera la aprobación manual. Recién con esa aprobación publica la versión en producción con las etiquetas `X.Y.Z` y `latest`.

## Parte 1 · Estrategia de ramas y versionado

### 1.1 Las ramas que usamos

Trabajamos con Git Flow. El detalle completo de cada rama está en [BRANCHING.md](BRANCHING.md); aquí va el resumen.

**`main`** es producción y solo recibe código desde `release/*` o `hotfix/*`. **`develop`** es la rama de integración, donde se juntan las funcionalidades terminadas. Las ramas **`feature/*`** nacen desde develop y vuelven a develop. Las ramas **`release/*`** preparan una versión: nacen desde develop y terminan en main. Las ramas **`hotfix/*`** nacen desde main para corregir un error urgente, sin arrastrar trabajo que todavía no está listo, y vuelven a main.

Cada vez que main cambia, abrimos un Pull Request de main hacia develop (el *back-merge*), para que develop no se quede atrás. Lo hicimos dos veces: en el PR #44, después de la release, y en el PR #46, después del hotfix.

### 1.2 Protección de la rama main

La rama main está protegida con el ruleset `proteccion-main` (*Settings, Rules, Rulesets*). Nadie puede subir cambios directo: todo entra por Pull Request. El PR necesita **1 aprobación** de otra persona, y si llega un commit nuevo después de aprobar, la aprobación se descarta y hay que volver a revisar. Además deben pasar los 8 controles del pipeline:

- Build + pruebas unitarias en contenedor
- TypeScript (tsc)
- Snyk
- GHAS - CodeQL
- GHAS - Dependency review
- GHAS - Secret scanning
- Docker Scout
- SonarCloud

Tampoco se puede borrar la rama ni reescribir su historial con un *force push*.

<p align="center">
  <img src="evidencias/eft/Evidencia%2001%20-%20regla%20de%20proteccion%20de%20main.png" alt="Evidencia 01">
  <br>
  <em>Evidencia 01 · Regla de proteccion de main</em>
</p>

<p align="center">
  <img src="evidencias/eft/Evidencia%2001b%20-%20regla%20de%20main%20aprobacion%20obligatoria.png" alt="Evidencia 01b">
  <br>
  <em>Evidencia 01b · Regla de main aprobacion obligatoria</em>
</p>

<p align="center">
  <img src="evidencias/eft/Evidencia%2001c%20-%20regla%20de%20main%20controles%20obligatorios.png" alt="Evidencia 01c">
  <br>
  <em>Evidencia 01c · Regla de main controles obligatorios</em>
</p>

### 1.3 Protección de la rama develop

La rama develop tiene el ruleset `proteccion-develop`. También exige Pull Request y los mismos 8 controles, pero no pide aprobación. La razón es que develop es la rama de trabajo diario del equipo: el pipeline ya garantiza que no entre código roto, y la revisión humana se exige al pasar a main, que es lo que llega al cliente.

<p align="center">
  <img src="evidencias/eft/Evidencia%2002%20-%20regla%20de%20proteccion%20de%20develop.png" alt="Evidencia 02">
  <br>
  <em>Evidencia 02 · Regla de proteccion de develop</em>
</p>

<p align="center">
  <img src="evidencias/eft/Evidencia%2002b%20-%20regla%20de%20develop%20pull%20request%20obligatorio.png" alt="Evidencia 02b">
  <br>
  <em>Evidencia 02b · Regla de develop pull request obligatorio</em>
</p>

<p align="center">
  <img src="evidencias/eft/Evidencia%2002c%20-%20regla%20de%20develop%20controles%20obligatorios.png" alt="Evidencia 02c">
  <br>
  <em>Evidencia 02c · Regla de develop controles obligatorios</em>
</p>

### 1.4 Versionado semántico

Usamos el formato **MAYOR.MENOR.PARCHE**. El número MAYOR sube cuando un cambio rompe la compatibilidad, el MENOR cuando se agrega una funcionalidad sin romper nada, y el PARCHE cuando se corrige un error sin agregar nada nuevo.

El proyecto venía en la versión 1.2.0. El despliegue continuo es una funcionalidad nueva que no rompe nada, por eso la release fue la **1.3.0**. La corrección posterior no agrega funcionalidad, solo arregla un error, por eso el hotfix fue la **1.3.1**. En cada caso el número se cambió en `package.json` con `npm version X.Y.Z --no-git-tag-version`, se registró en el [CHANGELOG.md](CHANGELOG.md) y se marcó con una etiqueta `vX.Y.Z` al publicar la Release.

### 1.5 Commits documentados

Los mensajes siguen la convención *Conventional Commits*: un prefijo con el tipo de cambio (`feat`, `fix`, `ci`, `docs`, `test`, `chore`), un título corto y un cuerpo que explica qué se hizo y por qué. Este es, por ejemplo, el commit del hotfix:

```
fix: corregir validacion invertida en DateValueObject

La condicion de checkDateIsValue estaba al reves: lanzaba error con las
fechas validas y dejaba pasar las invalidas. El error estaba en produccion
(v1.3.0) porque el archivo no tenia pruebas.

Se corrige la condicion, se agregan 3 pruebas unitarias (fecha valida, fecha
invalida y comparacion de fechas) y se sube la version a 1.3.1: es una
correccion sin funcionalidad nueva, por eso sube el numero PARCHE.
```

Los mensajes van sin tildes a propósito, porque en la terminal de Windows las tildes pueden guardarse con caracteres dañados.

### 1.6 El historial real de ramas

La captura muestra el historial con `git log --graph`. Se lee de abajo hacia arriba y se distinguen las cuatro etapas del ciclo:

1. La rama `feature/despliegue-continuo` trae tres commits: el del pipeline, el del error intencional y el de su corrección. Entra a develop con el PR #42.
2. La rama `release/1.3.0` sube la versión y entra a main con el PR #43, marcado con la etiqueta `v1.3.0`.
3. El PR #44 lleva main de vuelta a develop.
4. La rama `hotfix/1.3.1` nace desde main y vuelve a main con el PR #45, marcado con la etiqueta `v1.3.1`. El PR #46 sincroniza develop otra vez.

<p align="center">
  <img src="evidencias/eft/Evidencia%2008%20-%20grafico%20de%20ramas%20git%20flow.png" alt="Evidencia 08">
  <br>
  <em>Evidencia 08 · Grafico de ramas git flow</em>
</p>

## Parte 2 · Integración continua con GitHub Actions y Docker

### 2.1 Cuándo se ejecuta el pipeline

El workflow está en [`.github/workflows/ci.yml`](.github/workflows/ci.yml) y tiene estos disparadores:

```yaml
on:
  push:
    branches: [develop]
    tags: ['v*.*.*']
  pull_request:
    branches: [main, develop]
  workflow_dispatch:
```

El enunciado pide que el pipeline corra en el push a develop y en el Pull Request a main, y eso está cubierto. Además lo agregamos en los Pull Request hacia develop. Así un error se detecta antes de integrarse, y no después, cuando ya está en develop. El detalle está en las [observaciones](#observaciones). El disparador de etiquetas `v*.*.*` es el que activa el despliegue a producción, que se explica en la Parte 4.

### 2.2 Construcción de la imagen y pruebas dentro del contenedor

El [Dockerfile](Dockerfile) es multietapa:

- `base` instala las dependencias exactas del lockfile;
- `test` ejecuta las pruebas;
- `compile` transforma TypeScript a JavaScript;
- `runtime` es la imagen final, que solo lleva las dependencias de producción y el código compilado, corre con un usuario sin privilegios y no incluye npm.

El primer job del pipeline, **Build + pruebas unitarias en contenedor**, construye la etapa `test` y ejecuta las pruebas unitarias con Jest *dentro* del contenedor:

```bash
docker run --rm -v "$PWD/coverage:/app/coverage" auy1102-pipeline:test \
  npm run test:coverage -- --coverageReporters=lcov --coverageReporters=text
```

El informe de cobertura que genera se guarda como artefacto y SonarCloud lo usa después. Si una prueba falla, este job falla, y los jobs que dependen de él (SonarCloud, Docker Scout y la publicación) no se ejecutan.

### 2.3 Pull Request de feature hacia develop

La funcionalidad de despliegue continuo se desarrolló en la rama `feature/despliegue-continuo` y entró a develop con el PR #42. La captura muestra los controles del pipeline en verde en ese PR, antes del merge.

<p align="center">
  <img src="evidencias/eft/Evidencia%2003%20-%20pull%20request%20de%20feature%20hacia%20develop.png" alt="Evidencia 03">
  <br>
  <em>Evidencia 03 · Pull request de feature hacia develop</em>
</p>

### 2.4 Publicación en Docker Hub (entorno staging)

Cuando el PR se integra, el push a develop vuelve a ejecutar el pipeline. Si **todos** los controles terminan bien, el job **Publicar en Docker Hub (staging)** sube la imagen con la etiqueta `develop` y con el hash corto del commit. Si cualquier control falla o se cancela, la publicación no ocurre. Este job usa el entorno `staging` de GitHub, así que cada publicación queda registrada como un despliegue en ese entorno.

<p align="center">
  <img src="evidencias/eft/Evidencia%2009%20-%20pipeline%20de%20develop%20desplegado%20en%20staging.png" alt="Evidencia 09">
  <br>
  <em>Evidencia 09 · Pipeline de develop desplegado en staging</em>
</p>

### 2.5 Imágenes publicadas

En Docker Hub quedan las etiquetas de cada entorno:

- `develop` y los hashes de commit, que vienen de staging;
- `1.3.0` y `1.3.1`, una por cada versión desplegada en producción;
- `latest`, que siempre apunta a la última versión de producción, hoy la 1.3.1.

<p align="center">
  <img src="evidencias/eft/Evidencia%2010%20-%20imagenes%20publicadas%20en%20Docker%20Hub.png" alt="Evidencia 10">
  <br>
  <em>Evidencia 10 · Imagenes publicadas en Docker Hub</em>
</p>

<p align="center">
  <img src="evidencias/eft/Evidencia%2010b%20-%20imagenes%20publicadas%20en%20Docker%20Hub%20continuacion.png" alt="Evidencia 10b">
  <br>
  <em>Evidencia 10b · Imagenes publicadas en Docker Hub continuacion</em>
</p>

<p align="center">
  <img src="evidencias/eft/Evidencia%2010c%20-%20imagenes%20publicadas%20en%20Docker%20Hub%20continuacion.png" alt="Evidencia 10c">
  <br>
  <em>Evidencia 10c · Imagenes publicadas en Docker Hub continuacion</em>
</p>

## Parte 3 · Calidad y seguridad en el pipeline

### 3.1 SonarCloud en el Pull Request a main

El job **SonarCloud** analiza el código en cada Pull Request y usa el informe de cobertura de las pruebas. Está configurado con `sonar.qualitygate.wait=true`: el pipeline espera el resultado del Quality Gate, y si no se cumple, el job falla y el merge queda bloqueado. La captura muestra el Quality Gate aprobado en el PR #43, de la release 1.3.0 hacia main.

<p align="center">
  <img src="evidencias/eft/Evidencia%2012%20-%20SonarCloud%20aprobado%20en%20pull%20request%20a%20main.png" alt="Evidencia 12">
  <br>
  <em>Evidencia 12 · SonarCloud aprobado en pull request a main</em>
</p>

En esa captura la cobertura del código nuevo aparece en 0.0%. No es un problema: esa release no agregó código nuevo en `src/`, solo cambió la versión, el CHANGELOG y archivos del pipeline, y SonarCloud mide la cobertura sobre el código fuente. Lo explicamos en las [observaciones](#observaciones).

### 3.2 GitHub Advanced Security

GHAS cubre tres frentes dentro del pipeline:

- **GHAS - CodeQL** analiza el código TypeScript con las consultas `security-extended`. Si encuentra una alerta de severidad alta o crítica (CVSS 7.0 o más), el job falla.
- **GHAS - Dependency review** revisa las dependencias que un Pull Request agrega o cambia, y falla si alguna tiene una vulnerabilidad de severidad alta o superior.
- **GHAS - Secret scanning** busca con TruffleHog claves y tokens en el código y en todo el historial de commits.

A eso se suma la protección del propio repositorio: en *Settings, Advanced Security* están activados **Secret Protection** y **Push protection**. Con Push protection, GitHub rechaza un `git push` que contenga un secreto antes de que llegue al repositorio.

<p align="center">
  <img src="evidencias/eft/Evidencia%2011%20-%20secret%20scanning%20y%20push%20protection%20activados.png" alt="Evidencia 11">
  <br>
  <em>Evidencia 11 · Secret scanning y push protection activados</em>
</p>

### 3.3 Controles complementarios

**Snyk** revisa el código (falla con severidad alta o superior) y las dependencias de producción (falla con severidad crítica). **Docker Scout** revisa la imagen final: informa las vulnerabilidades críticas y altas, y falla si encuentra alguna crítica. **TypeScript (tsc)** verifica los tipos de todo el código.

### 3.4 Cómo se interrumpe el flujo

Hay dos barreras. La primera es el propio pipeline: si un control falla, los jobs que dependen de él no se ejecutan, y la publicación y el despliegue solo corren cuando todo lo anterior terminó bien. La segunda son los rulesets: los 8 controles son obligatorios en main y en develop, así que un Pull Request con un control en rojo no se puede integrar, aunque alguien lo apruebe.

## El pipeline falla, se corrige y vuelve a pasar

Esta sección muestra lo que faltó en la EP3: una evidencia de que el pipeline detiene un cambio con errores, se corrige y luego deja pasar el cambio.

En la rama `feature/despliegue-continuo`, el commit `8a2044e` (*test: introducir error intencional en isBiggerThan*) cambió a propósito la comparación `>` por `<` en `src/value-object/primitives/number-value-object.ts`. Así el método `isBiggerThan` respondía lo contrario de lo que debía. Al subir el commit, el PR #42 ejecutó el pipeline.

**Paso 1, el pipeline se detiene.** El job **Build + pruebas unitarias en contenedor** falló. Como SonarCloud y Docker Scout dependen de las pruebas, no se ejecutaron. El ruleset de develop bloqueó el merge del PR.

<p align="center">
  <img src="evidencias/eft/Evidencia%2013%20-%20pipeline%20detenido%20por%20prueba%20fallida.png" alt="Evidencia 13">
  <br>
  <em>Evidencia 13 · Pipeline detenido por prueba fallida</em>
</p>

**Paso 2, el log muestra la causa.** En el log del job se ve qué pruebas fallaron y el resumen `Tests: 2 failed, 29 passed, 31 total`. Las dos pruebas que detectaron el error son justamente las que verifican `isBiggerThan`.

<p align="center">
  <img src="evidencias/eft/Evidencia%2013b%20-%20prueba%20unitaria%20fallida%20en%20el%20log.png" alt="Evidencia 13b">
  <br>
  <em>Evidencia 13b · Prueba unitaria fallida en el log</em>
</p>

**Paso 3, la remediación.** El commit `e189044` (*fix: corregir comparacion en isBiggerThan*) devolvió la comparación a `>`. La pestaña Commits del PR muestra los tres commits en orden: la funcionalidad, el error y la corrección.

<p align="center">
  <img src="evidencias/eft/Evidencia%2014%20-%20commit%20de%20correccion.png" alt="Evidencia 14">
  <br>
  <em>Evidencia 14 · Commit de correccion</em>
</p>

**Paso 4, el pipeline vuelve a pasar.** Con la corrección, todos los controles terminaron en verde y el merge se habilitó. El PR #42 se integró a develop.

<p align="center">
  <img src="evidencias/eft/Evidencia%2015%20-%20pipeline%20en%20verde%20tras%20la%20correccion.png" alt="Evidencia 15">
  <br>
  <em>Evidencia 15 · Pipeline en verde tras la correccion</em>
</p>

El hotfix 1.3.1 de la Parte 4 es un segundo caso del mismo ciclo, pero con un error real: estaba en producción, las pruebas nuevas lo detectaron y la corrección pasó por todo el pipeline antes de volver a producción.

## Parte 4 · Despliegue continuo

### 4.1 Entornos y política de aprobación

En *Settings, Environments* configuramos dos entornos:

- **`staging`** no tiene reglas. Recibe automáticamente cada push a develop que pasa todos los controles.
- **`produccion`** es el entorno de producción simulado. Exige que uno de los revisores (`joseyovera` o `Felipexsi`) apruebe manualmente cada despliegue. Además solo acepta despliegues que vengan de una etiqueta `v*`, así que no se puede desplegar a producción desde una rama cualquiera.

<p align="center">
  <img src="evidencias/eft/Evidencia%2016%20-%20entorno%20produccion%20con%20aprobacion%20obligatoria.png" alt="Evidencia 16">
  <br>
  <em>Evidencia 16 · Entorno produccion con aprobacion obligatoria</em>
</p>

### 4.2 Release 1.3.0: revisión y aprobación

Desde develop se creó la rama `release/1.3.0`. En ella se subió la versión a 1.3.0 y se completó el CHANGELOG. El PR #43 hacia main pasó los 8 controles y quedó esperando la revisión obligatoria. Felipe lo revisó y lo aprobó, y recién entonces se pudo hacer el merge.

<p align="center">
  <img src="evidencias/eft/Evidencia%2004%20-%20pull%20request%20de%20release%20aprobado%20por%20Felipe.png" alt="Evidencia 04">
  <br>
  <em>Evidencia 04 · Pull request de release aprobado por Felipe</em>
</p>

Después del merge se publicó la Release `v1.3.0` en GitHub, que crea la etiqueta de la versión. Esa etiqueta es la que activa el despliegue continuo.

<p align="center">
  <img src="evidencias/eft/Evidencia%2005%20-%20release%20v1%203%200%20publicada.png" alt="Evidencia 05">
  <br>
  <em>Evidencia 05 · Release v1.3.0 publicada</em>
</p>

### 4.3 Pruebas de aceptación

La etiqueta ejecutó el pipeline (run #31). Primero se repitieron los controles, y luego el job **Pruebas de aceptación** construyó la imagen final (`runtime`) y ejecutó dentro de ella las pruebas de [`test/acceptance/acceptance.js`](test/acceptance/acceptance.js). Las pruebas unitarias revisan piezas sueltas del código fuente. Las de aceptación, en cambio, revisan el paquete ya compilado, tal como lo recibiría un cliente. Son cinco:

1. la API pública expone las clases esperadas;
2. `StringValueObject` funciona;
3. `NumberValueObject` funciona;
4. `EnumValueObject` rechaza los valores inválidos;
5. `fetchData` exige la variable `API_KEY`.

Si alguna falla, el despliegue a producción no se ejecuta.

<p align="center">
  <img src="evidencias/eft/Evidencia%2018%20-%20pruebas%20de%20aceptacion%20aprobadas.png" alt="Evidencia 18">
  <br>
  <em>Evidencia 18 · Pruebas de aceptacion aprobadas</em>
</p>

### 4.4 Aprobación manual y despliegue a producción

Con las pruebas de aceptación aprobadas, el job **Desplegar en producción** quedó detenido esperando revisión, porque el entorno `produccion` exige una aprobación.

<p align="center">
  <img src="evidencias/eft/Evidencia%2019%20-%20despliegue%20esperando%20aprobacion.png" alt="Evidencia 19">
  <br>
  <em>Evidencia 19 · Despliegue esperando aprobacion</em>
</p>

Al aprobar el despliegue, el job publicó la imagen en Docker Hub con las etiquetas `1.3.0` y `latest`. Después la descargó y levantó el contenedor, lo que simula la puesta en producción. El run terminó en estado Success.

<p align="center">
  <img src="evidencias/eft/Evidencia%2020%20-%20despliegue%20a%20produccion%20exitoso.png" alt="Evidencia 20">
  <br>
  <em>Evidencia 20 · Despliegue a produccion exitoso</em>
</p>

El log del job confirma la descarga de la imagen publicada, la ejecución del contenedor y el mensaje final `Versión 1.3.0 desplegada en el entorno produccion`.

<p align="center">
  <img src="evidencias/eft/Evidencia%2020b%20-%20log%20del%20despliegue%20en%20produccion.png" alt="Evidencia 20b">
  <br>
  <em>Evidencia 20b · Log del despliegue en produccion</em>
</p>

### 4.5 Hotfix 1.3.1: corrección urgente en producción

Con la versión 1.3.0 en producción encontramos un error real en `src/value-object/primitives/date-value-object.ts`. La condición que valida las fechas estaba invertida (`!Number.isNaN(...)`): rechazaba las fechas válidas y aceptaba las inválidas. Había llegado a producción porque ese archivo casi no tenía pruebas (6.66% de cobertura).

Como el error estaba en producción, la corrección se hizo en una rama `hotfix/1.3.1` creada **desde main**. Esa rama incluye la condición corregida, tres pruebas unitarias nuevas (`checkDateIsValid.test.ts`), la versión 1.3.1 en `package.json` y la entrada en el CHANGELOG. Antes de corregir, las tres pruebas fallaban. Con la corrección pasan todas.

El PR #45 hacia main pasó los 8 controles, pero el merge quedó bloqueado mientras faltaba la revisión obligatoria. Esto demuestra que, aunque el código esté correcto, nadie puede llevarlo a producción sin que otra persona lo revise.

<p align="center">
  <img src="evidencias/eft/Evidencia%2017%20-%20pull%20request%20bloqueado%20sin%20aprobacion.png" alt="Evidencia 17">
  <br>
  <em>Evidencia 17 · Pull request bloqueado sin aprobacion</em>
</p>

Felipe revisó y aprobó el PR, y con eso se habilitó el merge.

<p align="center">
  <img src="evidencias/eft/Evidencia%2006%20-%20pull%20request%20de%20hotfix%20aprobado%20por%20Felipe.png" alt="Evidencia 06">
  <br>
  <em>Evidencia 06 · Pull request de hotfix aprobado por Felipe</em>
</p>

Se publicó la Release `v1.3.1`.

<p align="center">
  <img src="evidencias/eft/Evidencia%2007%20-%20release%20v1%203%201%20publicada.png" alt="Evidencia 07">
  <br>
  <em>Evidencia 07 · Release v1.3.1 publicada</em>
</p>

La etiqueta ejecutó el mismo flujo que la release (run #35): controles, pruebas de aceptación, aprobación manual y despliegue. La imagen `1.3.1` quedó en producción y `latest` pasó a apuntar a ella. Por último, el PR #46 llevó la corrección de main a develop.

<p align="center">
  <img src="evidencias/eft/Evidencia%2020c%20-%20despliegue%20del%20hotfix%201%203%201%20en%20produccion.png" alt="Evidencia 20c">
  <br>
  <em>Evidencia 20c · Despliegue del hotfix 1.3.1 en produccion</em>
</p>

## Roles del equipo

**Jose Yovera** implementó los cambios del EFT: la configuración de rulesets y entornos, el workflow de despliegue continuo, las pruebas de aceptación, la release, el hotfix, la documentación y las evidencias.

**Felipe** actuó como revisor obligatorio. Revisó y aprobó el PR #43 de la release 1.3.0 y el PR #45 del hotfix 1.3.1 hacia main. Además figura como revisor del entorno `produccion`. Su aprobación demuestra que la política de revisión funciona: el autor de un cambio no puede aprobar su propio Pull Request hacia main.

## Observaciones

**1. El pipeline también corre en los Pull Request hacia develop.** El enunciado pide ejecutarlo en el push a develop y en el Pull Request a main, y ambos están cubiertos. Lo agregamos además en los PR hacia develop para detectar los errores antes de integrarlos. Si solo corriera en el push, un error se descubriría cuando ya está en develop. Gracias a esto, el error intencional de la demostración se detectó en el PR #42 y nunca llegó a develop.

**2. La release es la 1.3.0 y no la 1.0.0.** El proyecto heredado ya venía en la versión 1.2.0. Según SemVer, una funcionalidad nueva y compatible sube el número MENOR, así que la versión correcta era la 1.3.0. Volver a la 1.0.0 habría significado retroceder el número de versión.

**3. La cobertura del código nuevo aparece en 0.0% en SonarCloud (Evidencia 12).** SonarCloud mide la cobertura sobre el código fuente (`src/`). El PR de la release no agregó código nuevo ahí, solo cambió la versión, el CHANGELOG y archivos del pipeline. Por eso no hay código nuevo que cubrir. El Quality Gate se aprobó igual.

**4. SonarCloud y Docker Scout aparecen como "skipped" cuando fallan las pruebas (Evidencia 13).** Ambos dependen del job de pruebas (`needs: test`). Si las pruebas fallan, no tiene sentido analizar ni escanear un código que ya se sabe que está roto. Por eso GitHub los marca como omitidos, y el merge sigue bloqueado.

**5. El primer intento del despliegue de la v1.3.0 falló por un problema de red.** En la primera ejecución de la etiqueta, el paso `docker/setup-buildx-action` falló con el error `read: connection reset by peer`. Fue una falla temporal de conexión del runner de GitHub, no de nuestro código. Se resolvió con *Re-run failed jobs*, que vuelve a ejecutar solo los jobs fallidos, y el despliegue terminó bien.

**6. El hotfix corrigió un error real.** La validación invertida de `DateValueObject` no se inventó para la demostración: venía del proyecto original y llegó a producción porque ese archivo casi no tenía pruebas (6.66% de cobertura). Las tres pruebas nuevas fallaban antes de la corrección y pasan después. Así el error queda cubierto y no puede volver sin que el pipeline lo detecte.

**7. Las alertas de Dependabot no bloquean el pipeline.** La pestaña Security muestra alertas de Dependabot sobre dependencias que el proyecto ya traía del repositorio original. Dependency review solo evalúa las dependencias que un Pull Request agrega o cambia, y ninguno de nuestros PR introdujo una dependencia vulnerable. Snyk revisa las dependencias de producción y no encontró vulnerabilidades críticas. Por eso los controles pasan.

## Cómo ejecutarlo localmente

Con Docker instalado, desde la raíz del repositorio:

```bash
# Pruebas unitarias dentro del contenedor
docker build --target test -t auy1102-pipeline:test .
docker run --rm auy1102-pipeline:test

# Pruebas de aceptación sobre la imagen final
docker build --target runtime -t auy1102-pipeline:candidata .
docker run --rm -v "${PWD}/test/acceptance:/acceptance:ro" auy1102-pipeline:candidata node /acceptance/acceptance.js
```

## Conclusión

Con este EFT el repositorio cubre el ciclo de vida completo del software. Ningún cambio entra a develop ni a main sin pasar las pruebas y los controles de seguridad. Ningún cambio llega a main sin la revisión de otro integrante. Y ninguna versión llega a producción sin pasar las pruebas de aceptación y una aprobación manual. El ciclo real que recorrimos lo comprueba: el pipeline detuvo un error intencional hasta que se corrigió, publicó la versión 1.3.0 y luego permitió corregir un error de producción con la 1.3.1, sin saltarse ninguna de esas barreras.
