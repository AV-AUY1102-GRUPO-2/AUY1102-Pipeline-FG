# Estrategia de ramas y versionado

Este repositorio usa un modelo de ramas basado en **Git Flow**. La idea es simple: cada rama tiene un propósito y un nivel de riesgo distinto, y el código solo avanza hacia producción después de pasar por revisiones automáticas (el pipeline) y humanas (las aprobaciones).

```mermaid
%%{init: {"theme": "neutral", "gitGraph": {"mainBranchName": "main"}}}%%
gitGraph
    commit id: "v1.2.0"
    branch develop
    checkout develop
    branch feature/despliegue-continuo
    commit id: "pipeline CD"
    checkout develop
    merge feature/despliegue-continuo id: "PR a develop"
    branch release/1.3.0
    commit id: "version 1.3.0"
    checkout main
    merge release/1.3.0 id: "v1.3.0" tag: "v1.3.0"
    branch hotfix/1.3.1
    commit id: "correccion"
    checkout main
    merge hotfix/1.3.1 id: "v1.3.1" tag: "v1.3.1"
    checkout develop
    merge main id: "sincronizar develop"
```

## Las ramas y para qué sirve cada una

**`main`** es la rama de producción. Lo que está en main es lo que está desplegado o listo para desplegarse. Nadie sube código directo: solo recibe merges desde `release/*` o `hotfix/*`, siempre por Pull Request, con la aprobación de otro integrante y con todos los controles del pipeline en verde. Cada merge a main se marca con una etiqueta de versión (`vX.Y.Z`).

**`develop`** es la rama de integración. Aquí se juntan las funcionalidades terminadas antes de preparar una versión. También está protegida: todo entra por Pull Request y con el pipeline en verde, pero no exige aprobación, para que el equipo avance rápido sin perder el control de calidad. Cada push a develop despliega la imagen en el entorno **staging**.

**`feature/*`** son ramas de trabajo para una funcionalidad nueva (por ejemplo `feature/despliegue-continuo`). Nacen desde develop, vuelven a develop por Pull Request y se borran después del merge.

**`release/*`** preparan una versión para producción (por ejemplo `release/1.3.0`). Nacen desde develop cuando lo que hay está listo para salir. En ellas solo se hacen ajustes finales: el número de versión y el registro de cambios. Terminan en un Pull Request a main y, después, main se sincroniza de vuelta en develop.

**`hotfix/*`** corrigen un error urgente que ya está en producción (por ejemplo `hotfix/1.3.1`). Nacen **desde main**, no desde develop, para no arrastrar funcionalidades que todavía no están listas. Vuelven a main por Pull Request, con aprobación, y la corrección también se lleva a develop para que no se pierda.

**`fix/*`** y **`docs/*`** son variantes de feature para correcciones menores o documentación que no son urgentes. Siguen el mismo camino que una feature.

## Cómo se protege cada rama

Las reglas están en *Settings, Rules, Rulesets*:

- **`proteccion-main`:** Pull Request obligatorio, **1 aprobación** de otra persona, se descartan las aprobaciones si llegan commits nuevos, y deben pasar los 8 controles del pipeline (pruebas en contenedor, TypeScript, Snyk, CodeQL, Dependency review, Secret scanning, Docker Scout y SonarCloud). No se puede borrar la rama ni forzar el historial.
- **`proteccion-develop`:** Pull Request obligatorio y los mismos 8 controles, sin aprobación obligatoria.

Además, el entorno **`produccion`** (*Settings, Environments*) exige que un revisor apruebe manualmente cada despliegue, y solo acepta versiones etiquetadas `v*`.

## Versionado semántico (SemVer)

Las versiones siguen el formato **MAYOR.MENOR.PARCHE**:

- **MAYOR** sube cuando hay un cambio que rompe la compatibilidad (quien usa el paquete tendría que cambiar su código).
- **MENOR** sube cuando se agrega funcionalidad nueva sin romper nada.
- **PARCHE** sube cuando se corrige un error sin agregar funcionalidad.

El proyecto venía en la versión **1.2.0**. Agregar el despliegue continuo es funcionalidad nueva y compatible, por eso la release es **1.3.0**. La corrección urgente posterior no agrega nada nuevo, por eso el hotfix es **1.3.1**.

## Convención de commits

Los mensajes siguen *Conventional Commits*: un prefijo que dice el tipo de cambio, un título corto y un cuerpo que explica qué se hizo y por qué.

- `feat:` funcionalidad nueva
- `fix:` corrección de un error
- `ci:` cambios en el pipeline
- `docs:` documentación
- `test:` pruebas
- `chore:` mantenimiento (por ejemplo, subir la versión)

## El flujo completo, paso a paso

1. Crear la rama desde develop: `git checkout -b feature/nombre`.
2. Hacer commits pequeños y bien descritos.
3. Abrir un Pull Request hacia develop. El pipeline corre todos los controles; si alguno falla, el merge queda bloqueado hasta corregirlo.
4. Con todo en verde, merge a develop: la imagen se publica en **staging**.
5. Cuando develop está listo para salir, crear `release/X.Y.Z`, ajustar la versión y abrir un Pull Request a main.
6. Otro integrante revisa y aprueba. Merge a main.
7. Crear la etiqueta `vX.Y.Z` (Release en GitHub). El pipeline ejecuta las **pruebas de aceptación** sobre la imagen final y espera la **aprobación** del entorno produccion.
8. Al aprobar, la versión se publica en Docker Hub (`X.Y.Z` y `latest`) y se levanta en el entorno de producción simulado.
9. Sincronizar main de vuelta en develop.
