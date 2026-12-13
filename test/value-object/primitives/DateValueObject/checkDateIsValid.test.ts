import BirthDate from './__mocks__/BirthDate';

describe('DateValueObject', () => {
  describe('validacion de fechas', () => {
    it('acepta una fecha valida y la guarda en formato ISO', () => {
      const fecha = new BirthDate('2026-12-13');

      expect(fecha.value).toBe('2026-12-13T00:00:00.000Z');
    });

    it('rechaza una fecha invalida', () => {
      expect(() => new BirthDate('no-es-una-fecha')).toThrow('no es valida');
    });

    it('compara dos fechas validas', () => {
      const fecha = new BirthDate('2026-12-13');

      expect(fecha.isAfterThisDate('2026-01-01')).toBe(true);
      expect(fecha.isBeforeThisDate('2027-01-01')).toBe(true);
    });
  });
});