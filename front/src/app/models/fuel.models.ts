export type FuelType = 'FLEX' | 'GASOLINA' | 'ETANOL' | 'DIESEL';

export interface Vehicle {
  id: string;
  nome: string;
  tipoCombustivel: FuelType;
  /** Obrigatório quando tipoCombustivel === 'FLEX' */
  mediaGasolina?: number;
  /** Obrigatório quando tipoCombustivel === 'FLEX' */
  mediaEtanol?: number;
  /** Obrigatório quando tipoCombustivel !== 'FLEX' */
  mediaUnica?: number;
  createdAt: string;
  updatedAt: string;
}

export type VehiclePayload = Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>;

export interface CalculationInput {
  vehicle: Vehicle;
  distanciaKm: number;
  /** Usado para veículos monocombustível */
  precoLitro?: number;
  /** Usados para veículos FLEX */
  qtdEtanol?: number;
  precoEtanol?: number;
  qtdGasolina?: number;
  precoGasolina?: number;
}

export interface CalculationResult {
  custoTotal: number;
  custoPorKm: number;
  precoMedio: number;
  mediaPonderadaKmL: number;
  litrosConsumidos: number;
  distanciaKm: number;
  resumoAbastecimentos: string;
}

export interface CalculationOutcome {
  valid: boolean;
  error?: string;
  result?: CalculationResult;
}

export interface HistoryEntry {
  id: string;
  createdAt: string;
  vehicleId: string;
  vehicleNome: string;
  tipoCombustivel: FuelType;
  distanciaKm: number;
  qtdEtanol?: number;
  precoEtanol?: number;
  qtdGasolina?: number;
  precoGasolina?: number;
  precoLitro?: number;
  precoMedio: number;
  mediaPonderadaKmL: number;
  litrosConsumidos: number;
  custoTotal: number;
  custoPorKm: number;
  resumoAbastecimentos: string;
}

export const FUEL_LABELS: Record<FuelType, string> = {
  FLEX: 'Flex',
  GASOLINA: 'Gasolina',
  ETANOL: 'Etanol',
  DIESEL: 'Diesel',
};
