import {
  CalculationInput,
  CalculationOutcome,
  FUEL_LABELS,
  Vehicle,
} from '../models/fuel.models';

/**
 * Formata um número no padrão pt-BR com precisão fixa (arredondamento apenas na exibição).
 */
export function formatPtBrNumber(value: number, fractionDigits = 2): string {
  if (!Number.isFinite(value)) {
    return (0).toLocaleString('pt-BR', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    });
  }
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

/**
 * Formata litros consumidos mantendo até 2 casas decimais (ex: 45 ou 26,09).
 */
export function formatLiters(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 1e-9;
  return rounded.toLocaleString('pt-BR', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Formata consumo (km/L) sem zeros desnecessários (ex: 10 ou 11,5).
 */
export function formatConsumption(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '0';
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function formatCurrency(value: number): string {
  return `R$ ${formatPtBrNumber(value, 2)}`;
}

/**
 * Converte texto digitado pelo usuário (com vírgula ou ponto) em número finito.
 */
export function parseLocaleNumber(raw: string | number | null | undefined): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  if (!raw) return NaN;
  const normalized = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
}

/**
 * Motor matemático do FuelCalc.
 * Mantém precisão total de ponto flutuante nos cálculos intermediários —
 * o arredondamento para 2 casas decimais ocorre exclusivamente na exibição.
 */
export function calculateTripCost(input: CalculationInput): CalculationOutcome {
  const { vehicle, distanciaKm } = input;

  if (!Number.isFinite(distanciaKm) || distanciaKm <= 0) {
    return {
      valid: false,
      error: 'Informe uma distância percorrida maior que zero.',
    };
  }

  if (vehicle.tipoCombustivel === 'FLEX') {
    const qtdEtanol = Math.max(0, Math.floor(input.qtdEtanol ?? 0));
    const qtdGasolina = Math.max(0, Math.floor(input.qtdGasolina ?? 0));
    const totalAbastecimentos = qtdEtanol + qtdGasolina;

    if (totalAbastecimentos === 0) {
      return {
        valid: false,
        error: 'Adicione pelo menos 1 abastecimento de Etanol ou Gasolina.',
      };
    }

    const mediaGasolina = vehicle.mediaGasolina ?? 0;
    const mediaEtanol = vehicle.mediaEtanol ?? 0;
    if (mediaGasolina <= 0 || mediaEtanol <= 0) {
      return {
        valid: false,
        error: 'As médias de consumo do veículo Flex devem ser maiores que zero.',
      };
    }

    const precoEtanol = input.precoEtanol ?? 0;
    const precoGasolina = input.precoGasolina ?? 0;

    if (qtdEtanol > 0 && (!Number.isFinite(precoEtanol) || precoEtanol <= 0)) {
      return {
        valid: false,
        error: 'Informe um preço válido por litro para o Etanol.',
      };
    }

    if (qtdGasolina > 0 && (!Number.isFinite(precoGasolina) || precoGasolina <= 0)) {
      return {
        valid: false,
        error: 'Informe um preço válido por litro para a Gasolina.',
      };
    }

    // Regras matemáticas obrigatórias (sem arredondamento intermediário)
    const safePrecoEtanol = qtdEtanol > 0 ? precoEtanol : 0;
    const safePrecoGasolina = qtdGasolina > 0 ? precoGasolina : 0;

    const precoMedio =
      (qtdEtanol * safePrecoEtanol + qtdGasolina * safePrecoGasolina) / totalAbastecimentos;
    const mediaPonderadaKmL =
      (qtdEtanol * mediaEtanol + qtdGasolina * mediaGasolina) / totalAbastecimentos;
    const litrosConsumidos = distanciaKm / mediaPonderadaKmL;
    const custoTotal = litrosConsumidos * precoMedio;
    const custoPorKm = custoTotal / distanciaKm;

    const parts: string[] = [];
    if (qtdEtanol > 0) parts.push(`${qtdEtanol}x Etanol`);
    if (qtdGasolina > 0) parts.push(`${qtdGasolina}x Gasolina`);

    return {
      valid: true,
      result: {
        custoTotal,
        custoPorKm,
        precoMedio,
        mediaPonderadaKmL,
        litrosConsumidos,
        distanciaKm,
        resumoAbastecimentos: parts.join(' + '),
      },
    };
  }

  // Caso Monocombustível (Gasolina, Etanol ou Diesel)
  const mediaUnica = vehicle.mediaUnica ?? 0;
  if (!Number.isFinite(mediaUnica) || mediaUnica <= 0) {
    return {
      valid: false,
      error: 'A média de consumo do veículo deve ser maior que zero.',
    };
  }

  const precoLitro = input.precoLitro ?? 0;
  if (!Number.isFinite(precoLitro) || precoLitro <= 0) {
    return {
      valid: false,
      error: `Informe um valor válido por litro para ${FUEL_LABELS[vehicle.tipoCombustivel]}.`,
    };
  }

  // Regras matemáticas obrigatórias (sem arredondamento intermediário)
  const litrosConsumidos = distanciaKm / mediaUnica;
  const custoTotal = litrosConsumidos * precoLitro;
  const custoPorKm = custoTotal / distanciaKm;

  return {
    valid: true,
    result: {
      custoTotal,
      custoPorKm,
      precoMedio: precoLitro,
      mediaPonderadaKmL: mediaUnica,
      litrosConsumidos,
      distanciaKm,
      resumoAbastecimentos: `${FUEL_LABELS[vehicle.tipoCombustivel]} · R$ ${formatPtBrNumber(precoLitro, 2)}/L`,
    },
  };
}

export function getVehicleConsumptionBadges(vehicle: Vehicle): string[] {
  if (vehicle.tipoCombustivel === 'FLEX') {
    return [
      `${formatConsumption(vehicle.mediaGasolina)} km/L · Gasolina`,
      `${formatConsumption(vehicle.mediaEtanol)} km/L · Etanol`,
    ];
  }
  return [
    `${formatConsumption(vehicle.mediaUnica)} km/L · ${FUEL_LABELS[vehicle.tipoCombustivel]}`,
  ];
}

export function getVehicleConsumptionLine(vehicle: Vehicle): string {
  if (vehicle.tipoCombustivel === 'FLEX') {
    return `${formatConsumption(vehicle.mediaGasolina)} km/L Gasolina  ·  ${formatConsumption(vehicle.mediaEtanol)} km/L Etanol`;
  }
  return `${formatConsumption(vehicle.mediaUnica)} km/L ${FUEL_LABELS[vehicle.tipoCombustivel]}`;
}
