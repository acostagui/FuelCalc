import { Injectable, computed, signal } from '@angular/core';
import { HistoryEntry, Vehicle, VehiclePayload } from '../models/fuel.models';

const STORAGE_KEYS = {
  VEHICLES: 'fuelcalc.v1.vehicles',
  HISTORY: 'fuelcalc.v1.history',
  SELECTED_VEHICLE_ID: 'fuelcalc.v1.selectedVehicleId',
} as const;

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function createSeedVehicles(): Vehicle[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'veh_seed_flex_principal',
      nome: 'Carro Principal (Flex)',
      tipoCombustivel: 'FLEX',
      mediaGasolina: 10,
      mediaEtanol: 5,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'veh_seed_picape_diesel',
      nome: 'Picape Diesel',
      tipoCombustivel: 'DIESEL',
      mediaUnica: 11.5,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * Serviço de persistência encapsulado em LocalStorage com Signals.
 * A interface pública segue contrato de repositório para facilitar
 * migração futura para uma API REST (substituindo leitura/escrita local por HttpClient).
 */
@Injectable({
  providedIn: 'root',
})
export class FuelStorageService {
  private readonly vehiclesSignal = signal<Vehicle[]>([]);
  private readonly historySignal = signal<HistoryEntry[]>([]);
  private readonly selectedVehicleIdSignal = signal<string | null>(null);

  readonly vehicles = this.vehiclesSignal.asReadonly();
  readonly history = computed(() =>
    [...this.historySignal()].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    ),
  );
  readonly selectedVehicleId = this.selectedVehicleIdSignal.asReadonly();

  readonly selectedVehicle = computed<Vehicle | null>(() => {
    const list = this.vehiclesSignal();
    if (list.length === 0) return null;
    const activeId = this.selectedVehicleIdSignal();
    return list.find((v) => v.id === activeId) ?? list[0];
  });

  constructor() {
    this.hydrate();
  }

  private hydrate(): void {
    const storedVehiclesRaw = this.readRaw(STORAGE_KEYS.VEHICLES);
    let vehicles: Vehicle[];

    if (storedVehiclesRaw === null) {
      vehicles = createSeedVehicles();
      this.writeJson(STORAGE_KEYS.VEHICLES, vehicles);
    } else {
      const parsed = this.safeParse<Vehicle[]>(storedVehiclesRaw, []);
      if (parsed.length === 0) {
        vehicles = [];
      } else {
        vehicles = parsed;
      }
    }

    const storedHistoryRaw = this.readRaw(STORAGE_KEYS.HISTORY);
    const history = storedHistoryRaw
      ? this.safeParse<HistoryEntry[]>(storedHistoryRaw, [])
      : [];

    const storedSelectedId = this.readRaw(STORAGE_KEYS.SELECTED_VEHICLE_ID);
    const validSelectedId =
      storedSelectedId && vehicles.some((v) => v.id === storedSelectedId)
        ? storedSelectedId
        : (vehicles[0]?.id ?? null);

    this.vehiclesSignal.set(vehicles);
    this.historySignal.set(history);
    this.selectedVehicleIdSignal.set(validSelectedId);
  }

  selectVehicle(vehicleId: string): void {
    if (!this.vehiclesSignal().some((v) => v.id === vehicleId)) return;
    this.selectedVehicleIdSignal.set(vehicleId);
    this.writeRaw(STORAGE_KEYS.SELECTED_VEHICLE_ID, vehicleId);
  }

  getVehicleById(vehicleId: string): Vehicle | undefined {
    return this.vehiclesSignal().find((v) => v.id === vehicleId);
  }

  addVehicle(payload: VehiclePayload): Vehicle {
    const now = new Date().toISOString();
    const newVehicle: Vehicle = {
      ...this.normalizeVehiclePayload(payload),
      id: generateId('veh'),
      createdAt: now,
      updatedAt: now,
    };

    const updated = [...this.vehiclesSignal(), newVehicle];
    this.vehiclesSignal.set(updated);
    this.writeJson(STORAGE_KEYS.VEHICLES, updated);

    this.selectVehicle(newVehicle.id);
    return newVehicle;
  }

  updateVehicle(vehicleId: string, payload: VehiclePayload): Vehicle | null {
    const existing = this.getVehicleById(vehicleId);
    if (!existing) return null;

    const updatedVehicle: Vehicle = {
      ...existing,
      ...this.normalizeVehiclePayload(payload),
      updatedAt: new Date().toISOString(),
    };

    const updatedList = this.vehiclesSignal().map((v) =>
      v.id === vehicleId ? updatedVehicle : v,
    );
    this.vehiclesSignal.set(updatedList);
    this.writeJson(STORAGE_KEYS.VEHICLES, updatedList);
    return updatedVehicle;
  }

  deleteVehicle(vehicleId: string): void {
    const updatedList = this.vehiclesSignal().filter((v) => v.id !== vehicleId);
    this.vehiclesSignal.set(updatedList);
    this.writeJson(STORAGE_KEYS.VEHICLES, updatedList);

    if (this.selectedVehicleIdSignal() === vehicleId) {
      const nextId = updatedList[0]?.id ?? null;
      this.selectedVehicleIdSignal.set(nextId);
      if (nextId) {
        this.writeRaw(STORAGE_KEYS.SELECTED_VEHICLE_ID, nextId);
      } else {
        this.removeRaw(STORAGE_KEYS.SELECTED_VEHICLE_ID);
      }
    }
  }

  addHistoryEntry(entry: Omit<HistoryEntry, 'id' | 'createdAt'>): HistoryEntry {
    const record: HistoryEntry = {
      ...entry,
      id: generateId('calc'),
      createdAt: new Date().toISOString(),
    };

    const updated = [record, ...this.historySignal()];
    this.historySignal.set(updated);
    this.writeJson(STORAGE_KEYS.HISTORY, updated);
    return record;
  }

  deleteHistoryEntry(entryId: string): void {
    const updated = this.historySignal().filter((item) => item.id !== entryId);
    this.historySignal.set(updated);
    this.writeJson(STORAGE_KEYS.HISTORY, updated);
  }

  private normalizeVehiclePayload(payload: VehiclePayload): VehiclePayload {
    const nome = payload.nome.trim();
    if (payload.tipoCombustivel === 'FLEX') {
      return {
        nome,
        tipoCombustivel: 'FLEX',
        mediaGasolina: payload.mediaGasolina,
        mediaEtanol: payload.mediaEtanol,
        mediaUnica: undefined,
      };
    }

    return {
      nome,
      tipoCombustivel: payload.tipoCombustivel,
      mediaGasolina: undefined,
      mediaEtanol: undefined,
      mediaUnica: payload.mediaUnica,
    };
  }

  private readRaw(key: string): string | null {
    try {
      return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }

  private writeRaw(key: string, value: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch {
      // Storage indisponível (modo privado restrito ou cota excedida)
    }
  }

  private removeRaw(key: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(key);
      }
    } catch {
      // Ignora erro de storage
    }
  }

  private writeJson(key: string, value: unknown): void {
    this.writeRaw(key, JSON.stringify(value));
  }

  private safeParse<T>(raw: string, fallback: T): T {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
}
