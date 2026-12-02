import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { FuelStorageService } from './fuel-storage.service';

describe('FuelStorageService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('seeds two default vehicles when LocalStorage is empty', () => {
    const service = TestBed.inject(FuelStorageService);
    const vehicles = service.vehicles();

    expect(vehicles.length).toBe(2);
    expect(vehicles[0].nome).toBe('Carro Principal (Flex)');
    expect(vehicles[0].tipoCombustivel).toBe('FLEX');
    expect(vehicles[0].mediaGasolina).toBe(10);
    expect(vehicles[0].mediaEtanol).toBe(5);

    expect(vehicles[1].nome).toBe('Picape Diesel');
    expect(vehicles[1].tipoCombustivel).toBe('DIESEL');
    expect(vehicles[1].mediaUnica).toBe(11.5);
  });

  it('persists added, updated, and deleted vehicles and history entries', () => {
    const service = TestBed.inject(FuelStorageService);
    const added = service.addVehicle({
      nome: 'Hatch Cidade',
      tipoCombustivel: 'GASOLINA',
      mediaUnica: 13.2,
    });

    expect(service.vehicles().length).toBe(3);
    expect(service.selectedVehicle()?.id).toBe(added.id);

    service.updateVehicle(added.id, {
      nome: 'Hatch Cidade Atualizado',
      tipoCombustivel: 'ETANOL',
      mediaUnica: 9.1,
    });
    expect(service.getVehicleById(added.id)?.nome).toBe('Hatch Cidade Atualizado');
    expect(service.getVehicleById(added.id)?.mediaUnica).toBe(9.1);

    const entry = service.addHistoryEntry({
      vehicleId: added.id,
      vehicleNome: 'Hatch Cidade Atualizado',
      tipoCombustivel: 'ETANOL',
      distanciaKm: 182,
      precoLitro: 4,
      precoMedio: 4,
      mediaPonderadaKmL: 9.1,
      litrosConsumidos: 20,
      custoTotal: 80,
      custoPorKm: 80 / 182,
      resumoAbastecimentos: 'Etanol · R$ 4,00/L',
    });

    expect(service.history().length).toBe(1);
    service.deleteHistoryEntry(entry.id);
    expect(service.history().length).toBe(0);

    service.deleteVehicle(added.id);
    expect(service.vehicles().length).toBe(2);
  });
});
