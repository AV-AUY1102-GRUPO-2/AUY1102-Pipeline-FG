# Informe Evaluación Parcial 3 · AUY1102 Ciclo de Vida del Software

**Integrantes:** Jose Yovera ([@joseyovera](https://github.com/joseyovera)) y Felipe ([@Felipexsi](https://github.com/Felipexsi))

**Repositorio:** [AV-AUY1102-GRUPO-2/AUY1102-Pipeline-FG](https://github.com/AV-AUY1102-GRUPO-2/AUY1102-Pipeline-FG) (público)

**Ruta del workflow:** [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

**Imagen publicada:** [joseyovera/auy1102-pipeline](https://hub.docker.com/r/joseyovera/auy1102-pipeline)

**Documentación paso a paso:** [Wiki del proyecto, sección EP3](https://github.com/AV-AUY1102-GRUPO-2/AUY1102-Pipeline-FG/wiki/EP3-01-Resumen-del-pipeline)

## Introducción

En la Evaluación Parcial 2 revisamos la calidad y la seguridad del proyecto con varias herramientas, pero cada una se ejecutaba por separado y a mano. En esta evaluación el objetivo fue unirlas en un solo pipeline de integración y despliegue continuo con GitHub Actions. Ahora, cada vez que se sube un cambio, el pipeline construye la imagen de Docker, ejecuta las pruebas unitarias dentro del contenedor, revisa el código y la imagen con SonarCloud, Snyk, GitHub Advanced Security y Docker Scout, y publica la imagen en Docker Hub solo si todos los controles terminan bien.

Trabajamos igual que en la EP2: cada tarea en su propia rama, con un Pull Request hacia develop, y al final un Pull Request de develop hacia main (el #29). Las capturas de esta evaluación están en la carpeta [`evidencias/ep3`](evidencias/ep3), y cada una aparece también dentro del paso correspondiente de la wiki.

## El Dockerfile

Creamos un Dockerfile multietapa con cuatro etapas. La etapa base instala las dependencias exactas del lockfile, la etapa test ejecuta las pruebas, la etapa compile transforma el código TypeScript a JavaScript y la etapa runtime es la imagen final, que solo lleva las dependencias de producción y el código compilado. La imagen final se ejecuta con un usuario sin privilegios, actualiza los paquetes del sistema Alpine y no incluye npm, corepack ni yarn, porque para ejecutar el programa basta con Node. Gracias a esto pesa alrededor de 63 MB, frente a los 281 MB de la imagen de pruebas.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2001%20Dockerfile%20multietapa.png" alt="Evidencia 01">
  <br>
  <em>Evidencia 01 · Dockerfile multietapa</em>
</p>

<br>

## El workflow y sus disparadores

El workflow está en `.github/workflows/ci.yml` y se ejecuta con cada push a la rama develop y con cada Pull Request hacia main. En develop revisa todo y, si no hay problemas, publica la imagen. En un Pull Request a main revisa todo, incluidos SonarCloud y la revisión de dependencias, pero no publica, porque su función es aprobar o rechazar el cambio antes de que llegue a main.

Las claves de Docker Hub, SonarCloud y Snyk no están escritas en el código. Están guardadas como secretos del repositorio, y GitHub nunca muestra su valor. Además, el workflow tiene por defecto solo permiso de lectura, y cuando llegan dos cambios seguidos a la misma rama, cancela la ejecución antigua para no revisar una versión que ya quedó vieja.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2002%20disparadores%20del%20workflow.png" alt="Evidencia 02">
  <br>
  <em>Evidencia 02 · Disparadores del workflow</em>
</p>

<br>

<p align="center">
  <img src="evidencias/ep3/Evidencia%2003%20secretos%20configurados%20en%20GitHub.png" alt="Evidencia 03">
  <br>
  <em>Evidencia 03 · Secretos configurados en GitHub</em>
</p>

<br>

## Pruebas dentro del contenedor y publicación

El primer job construye la imagen de pruebas y ejecuta Jest dentro de ella, de modo que el código se prueba en el mismo entorno en que se va a distribuir. En la versión final pasan las 31 pruebas de los 11 archivos de prueba, incluidas las 13 que escribió Felipe para el código corregido. El informe de cobertura se guarda para que lo use SonarCloud.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2004%20pruebas%20unitarias%20dentro%20del%20contenedor.png" alt="Evidencia 04">
  <br>
  <em>Evidencia 04 · Pruebas unitarias dentro del contenedor</em>
</p>

<br>

El último job publica la imagen en Docker Hub. Solo se ejecuta en un push a develop y solo si ningún control anterior falló. La imagen se sube con dos etiquetas: develop, que siempre apunta a la última versión aprobada, y el código corto del commit, que identifica la versión exacta.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2005%20pipeline%20develop%20todo%20en%20verde.png" alt="Evidencia 05">
  <br>
  <em>Evidencia 05 · Pipeline en develop con todos los controles en verde</em>
</p>

<br>

<p align="center">
  <img src="evidencias/ep3/Evidencia%2006%20imagen%20publicada%20en%20Docker%20Hub.png" alt="Evidencia 06">
  <br>
  <em>Evidencia 06 · Imagen publicada en Docker Hub</em>
</p>

<br>

## SonarCloud y Snyk

SonarCloud revisa la calidad y la seguridad del código y aplica un Quality Gate, que funciona como una nota mínima para el código nuevo. Lo configuramos para que el pipeline espere ese resultado y se detenga si no se aprueba. En el primer Pull Request a main obtuvo nota E en seguridad por un problema de Cross-Site Scripting. Después de corregirlo, el Quality Gate quedó aprobado, sin problemas nuevos y con 98,8 % de cobertura en el código nuevo.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2007%20SonarCloud%20Quality%20Gate%20aprobado.png" alt="Evidencia 07">
  <br>
  <em>Evidencia 07 · Quality Gate de SonarCloud aprobado</em>
</p>

<br>

Snyk revisa nuestro código y detiene el pipeline ante problemas altos o críticos, y también revisa las librerías de producción y lo detiene ante problemas críticos. Al comienzo encontró una clave de API escrita en el código y el mismo Cross-Site Scripting. La clave se movió a una variable de entorno. El Cross-Site Scripting necesitó tres intentos: primero una función propia para escapar el texto, después la librería escape-html y, finalmente, cambiar la respuesta del servidor de HTML a JSON, que el navegador nunca ejecuta como código. Con eso Snyk terminó con cero problemas.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2008%20Snyk%20sin%20vulnerabilidades%20altas.png" alt="Evidencia 08">
  <br>
  <em>Evidencia 08 · Snyk sin vulnerabilidades altas</em>
</p>

<br>

## GitHub Advanced Security

Usamos tres controles de GitHub Advanced Security. CodeQL analiza el código y agregamos un paso que lee sus resultados y detiene el pipeline si hay alertas de severidad alta o crítica. Dependency review revisa en cada Pull Request a main si se agregan librerías vulnerables o con licencias incompatibles, y en el PR final no encontró ninguna. Para el escaneo de secretos usamos TruffleHog, que busca contraseñas y tokens en el código y en todo el historial de commits, y que no encontró ningún secreto.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2009%20CodeQL%20y%20Dependency%20review.png" alt="Evidencia 09">
  <br>
  <em>Evidencia 09 · CodeQL y Dependency review</em>
</p>

<br>

<p align="center">
  <img src="evidencias/ep3/Evidencia%2010%20secret%20scanning%20sin%20secretos.png" alt="Evidencia 10">
  <br>
  <em>Evidencia 10 · Secret scanning sin secretos</em>
</p>

<br>

## Docker Scout

Docker Scout revisa la imagen completa: el sistema operativo, Node y cada librería que va dentro. El primer análisis encontró 12 vulnerabilidades. Al actualizar los paquetes de Alpine y quitar npm, corepack y yarn de la imagen final, quedó solo una vulnerabilidad alta, en la librería musl, que todavía no tiene una versión corregida publicada. Como no se puede corregir por ahora, decidimos que Scout informe las vulnerabilidades altas y bloquee el despliegue solo con las críticas. Así el problema queda visible sin detener todo el trabajo, y desaparecerá cuando Alpine publique el parche y se vuelva a construir la imagen.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2011%20docker%20scout%20antes%2012%20vulnerabilidades.png" alt="Evidencia 11">
  <br>
  <em>Evidencia 11 · Docker Scout antes de la corrección</em>
</p>

<br>

<p align="center">
  <img src="evidencias/ep3/Evidencia%2012%20docker%20scout%20despues%20sin%20criticas.png" alt="Evidencia 12">
  <br>
  <em>Evidencia 12 · Docker Scout después de la corrección</em>
</p>

<br>

## La barrera de despliegue

La pauta pide interrumpir el despliegue si aparecen problemas críticos, y pudimos verlo funcionar en un caso real. Después de fusionar uno de los intentos de corrección del Cross-Site Scripting, Snyk volvió a detectar el problema, su job quedó en rojo y el job de publicación se omitió, así que no se subió ninguna imagen a Docker Hub. Cuando se corrigió el código, el pipeline volvió a pasar y la imagen se publicó.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2013%20pipeline%20bloquea%20el%20despliegue.png" alt="Evidencia 13">
  <br>
  <em>Evidencia 13 · El pipeline bloquea el despliegue cuando Snyk encuentra un problema</em>
</p>

<br>

## Entrega final

El Pull Request #29 llevó todo el trabajo de develop a main. En su última ejecución pasaron los nueve controles, incluidos SonarCloud y Dependency review, y después se hizo el merge con 28 commits. El repositorio es público: al ser un fork del repositorio público de Duoc UC, GitHub lo mantiene público automáticamente.

<p align="center">
  <img src="evidencias/ep3/Evidencia%2014%20PR%2029%20con%20todos%20los%20controles%20en%20verde.png" alt="Evidencia 14">
  <br>
  <em>Evidencia 14 · Pull Request #29 con todos los controles en verde</em>
</p>

<br>

<p align="center">
  <img src="evidencias/ep3/Evidencia%2015%20PR%2029%20fusionado%20en%20main.png" alt="Evidencia 15">
  <br>
  <em>Evidencia 15 · Pull Request #29 fusionado en main</em>
</p>

<br>

<p align="center">
  <img src="evidencias/ep3/Evidencia%2016%20repositorio%20publico.png" alt="Evidencia 16">
  <br>
  <em>Evidencia 16 · Repositorio público</em>
</p>

<br>

## Distribución del trabajo

Jose preparó la base del proyecto: sincronizó el lockfile, quitó dependencias sin uso y corrigió una prueba que fallaba al azar. Después creó el Dockerfile multietapa y el pipeline base con las pruebas en contenedor, Docker Scout y la publicación en Docker Hub, y aseguró la imagen final. También corrigió el código vulnerable de `src`, ajustó la barrera de Docker Scout, cerró el Cross-Site Scripting que marcaba Snyk, agregó el escaneo de secretos con TruffleHog, tomó las evidencias y redactó la documentación.

Felipe integró SonarCloud, Snyk y GitHub Advanced Security al pipeline, con la configuración de SonarCloud. Corrigió el paso que lee los resultados de CodeQL, escribió las pruebas unitarias del código corregido, aplicó la librería escape-html y abrió y fusionó el Pull Request final hacia main.

## Conclusión

Lo más importante de esta evaluación es que la revisión de calidad y seguridad dejó de depender de que alguien se acuerde de hacerla. El pipeline revisa cada cambio de forma automática y, si encuentra algo grave, no deja que llegue a Docker Hub. También aprendimos que cada herramienta mira algo distinto: Snyk y SonarCloud revisan nuestro código, Dependency review las librerías nuevas, TruffleHog los secretos y Docker Scout la imagen completa. Ninguna reemplaza a las otras.

También vimos que un pipeline casi nunca funciona a la primera. Tuvimos que resolver un lockfile desincronizado, una prueba inestable, un problema de permisos de Docker Scout y un Cross-Site Scripting que la herramienta seguía detectando aunque el código ya estaba protegido. Cada error nos obligó a entender mejor qué revisa cada herramienta y por qué. El detalle de cada problema está en la página [Problemas encontrados y soluciones](https://github.com/AV-AUY1102-GRUPO-2/AUY1102-Pipeline-FG/wiki/EP3-09-Problemas-y-soluciones) de la wiki.

## Reflexión de Jose

Al principio el pipeline me parecía algo muy grande, pero armándolo por partes entendí que es una cadena de revisiones donde cada una cuida algo distinto. Lo que más me costó fue el error de Snyk, porque el código ya estaba protegido y la herramienta lo seguía marcando; ahí aprendí que también hay que escribir el código de una forma que la herramienta pueda reconocer. Lo que más me gustó fue ver que el pipeline bloqueó la publicación solo, sin que nadie tuviera que revisarlo a mano.
