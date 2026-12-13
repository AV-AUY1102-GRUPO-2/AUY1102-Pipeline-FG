/*
 * Pruebas de aceptación
 *
 * Se ejecutan DENTRO de la imagen final (etapa runtime), contra el código
 * compilado en /app/dist, tal como lo usaría un cliente del paquete.
 * Si alguna falla, el pipeline se detiene y la versión NO se despliega
 * en producción.
 *
 * Uso en el pipeline:
 *   docker run --rm -v "$PWD/test/acceptance:/acceptance:ro" <imagen> node /acceptance/acceptance.js
 */
const assert = require('node:assert/strict');

const ruta = process.env.APP_DIST || '/app/dist';
const paquete = require(ruta);

let aprobadas = 0;

async function prueba(nombre, fn) {
  await fn();
  aprobadas += 1;
  console.log(`  OK  ${nombre}`);
}

class Nombre extends paquete.StringValueObject {}
class Monto extends paquete.NumberValueObject {}
class Estado extends paquete.EnumValueObject {
  constructor(valor) {
    super(valor, ['activo', 'inactivo']);
  }
  throwErrorForInvalidValue(valor) {
    throw new Error(`Estado inválido: ${valor}`);
  }
}

async function main() {
  console.log('Pruebas de aceptación sobre la imagen final');

  await prueba('el paquete expone su API pública', () => {
    for (const nombre of ['StringValueObject', 'NumberValueObject', 'EnumValueObject', 'DateValueObject', 'fetchData']) {
      assert.ok(paquete[nombre], `falta ${nombre} en la API pública`);
    }
  });

  await prueba('un cliente puede crear y comparar textos', () => {
    const nombre = new Nombre('Duoc UC');
    assert.equal(nombre.toString(), 'Duoc UC');
    assert.equal(nombre.equalsTo('Duoc UC'), true);
    assert.equal(nombre.differentTo('Otro'), true);
    assert.equal(nombre.isEmpty(), false);
  });

  await prueba('un cliente puede comparar montos', () => {
    const cien = new Monto(100);
    const cincuenta = new Monto(50);
    assert.equal(cien.isBiggerThan(cincuenta), true);
    assert.equal(cincuenta.isSmallerThan(cien), true);
    assert.equal(cien.equalsTo(new Monto(100)), true);
  });

  await prueba('un valor fuera de la lista permitida se rechaza', () => {
    assert.equal(new Estado('activo').value, 'activo');
    assert.throws(() => new Estado('borrado'), /Estado inválido/);
  });

  await prueba('la imagen no trae claves: fetchData exige API_KEY', async () => {
    delete process.env.API_KEY;
    await assert.rejects(() => paquete.fetchData(undefined), /API_KEY/);
  });

  console.log(`Resultado: ${aprobadas} pruebas de aceptación aprobadas`);
}

main().catch((error) => {
  console.error(`  FALLA  ${error.message}`);
  console.error('Pruebas de aceptación fallidas: la versión NO se despliega');
  process.exit(1);
});
