import { describe, expect, it } from 'vitest';
import { Vehicle } from '../models/fuel.models';
import { calculateTripCost, formatCurrency, formatPtBrNumber } from './fuel-calculator';

const flexVehicle: Vehicle = {
  id: 'v1',
  nome: 'Carro Principal (Flex)',
  tipoCombustivel: 'FLEX',
  mediaGasolina: 10,
  mediaEtanol: 5,
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
};

const dieselVehicle: Vehicle = {
  id: 'v2',
  nome: 'Picape Diesel',
  tipoCombustivel: 'DIESEL',
  mediaUnica: 11.5,
  createdAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
};

describe('calculateTripCost', () => {
  it('calculates exact weighted FLEX cost without premature intermediate rounding', () => {
    const outcome = calculateTripCost({
      vehicle: flexVehicle,
      distanciaKm: 300,
      qtdEtanol: 2,
      precoEtanol: 4,
      qtdGasolina: 1,
      precoGasolina: 6,
    });

    expect(outcome.valid).toBe(true);
    expect(outcome.result).toBeDefined();
    // Exact math: precoMedio = 14/3, mediaPonderada = 20/3, litros = 45, custoTotal = 210
    expect(outcome.result!.litrosConsumidos).toBeCloseTo(45, 10);
    expect(outcome.result!.custoTotal).toBeCloseTo(210, 10);
    expect(outcome.result!.custoPorKm).toBeCloseTo(0.7, 10);
    expect(formatPtBrNumber(outcome.result!.precoMedio, 2)).toBe('4,67');
    expect(formatPtBrNumber(outcome.result!.mediaPonderadaKmL, 2)).toBe('6,67');
    expect(formatCurrency(outcome.result!.custoTotal)).toBe('R$ 210,00');
    expect(outcome.result!.resumoAbastecimentos).toBe('2x Etanol + 1x Gasolina');
  });

  it('allows FLEX calculation when one fuel counter is 0 without requiring its price', () => {
    const outcome = calculateTripCost({
      vehicle: flexVehicle,
      distanciaKm: 200,
      qtdEtanol: 0,
      precoEtanol: 0,
      qtdGasolina: 2,
      precoGasolina: 6,
    });

    expect(outcome.valid).toBe(true);
    expect(outcome.result!.litrosConsumidos).toBeCloseTo(20, 10);
    expect(outcome.result!.custoTotal).toBeCloseTo(120, 10);
    expect(outcome.result!.resumoAbastecimentos).toBe('2x Gasolina');
  });

  it('rejects FLEX calculation when totalAbastecimentos === 0', () => {
    const outcome = calculateTripCost({
      vehicle: flexVehicle,
      distanciaKm: 300,
      qtdEtanol: 0,
      precoEtanol: 4,
      qtdGasolina: 0,
      precoGasolina: 6,
    });

    expect(outcome.valid).toBe(false);
    expect(outcome.error).toBeTruthy();
  });

  it('rejects calculation when distanciaKm <= 0', () => {
    const outcome = calculateTripCost({
      vehicle: dieselVehicle,
      distanciaKm: 0,
      precoLitro: 6.2,
    });

    expect(outcome.valid).toBe(false);
    expect(outcome.error).toBeTruthy();
  });

  it('calculates Monocombustivel accurately with full precision', () => {
    const outcome = calculateTripCost({
      vehicle: dieselVehicle,
      distanciaKm: 230,
      precoLitro: 6.2,
    });

    expect(outcome.valid).toBe(true);
    expect(outcome.result!.litrosConsumidos).toBeCloseTo(20, 10);
    expect(outcome.result!.custoTotal).toBeCloseTo(124, 10);
    expect(outcome.result!.resumoAbastecimentos).toBe('Diesel · R$ 6,20/L');
  });
});
