# Registro de cambios

Este proyecto sigue el versionado semántico (MAYOR.MENOR.PARCHE). El detalle de la estrategia está en [BRANCHING.md](BRANCHING.md).

## [1.3.1] - 2026-12-13

### Corregido

- `DateValueObject` rechazaba las fechas válidas y aceptaba las inválidas, porque la condición de validación estaba invertida. Se corrige la condición y se agregan pruebas unitarias que cubren la validación y la comparación de fechas.

## [1.3.0] - 2026-12-13

### Agregado

- Despliegue continuo: cada versión `vX.Y.Z` ejecuta las pruebas de aceptación sobre la imagen final y se despliega en el entorno `produccion` después de una aprobación manual.
- Pruebas de aceptación en `test/acceptance/acceptance.js`, que prueban la imagen final como la usaría un cliente.
- Entorno `staging`: cada push a develop publica la imagen `develop` en Docker Hub.
- `BRANCHING.md` con la estrategia de ramas (main, develop, feature, release y hotfix), las reglas de protección y el versionado semántico.

### Cambiado

- El pipeline también se ejecuta en los Pull Request hacia develop, para detectar errores antes de integrar.
- Las ramas main y develop quedan protegidas con rulesets: Pull Request obligatorio y los 8 controles del pipeline; main además exige una aprobación.

## [1.2.0]

- Versión heredada del repositorio original, con el pipeline CI/CD de la EP3: Docker multietapa, pruebas en contenedor, SonarCloud, Snyk, GitHub Advanced Security y Docker Scout.
