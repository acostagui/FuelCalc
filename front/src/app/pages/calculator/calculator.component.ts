import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FUEL_LABELS, FuelType, Vehicle } from '../../models/fuel.models';
import { FuelStorageService } from '../../services/fuel-storage.service';
import { ToastService } from '../../services/toast.service';
import {
  calculateTripCost,
  formatCurrency,
  formatLiters,
  formatPtBrNumber,
  getVehicleConsumptionBadges,
  parseLocaleNumber,
} from '../../utils/fuel-calculator';

const DEFAULT_MONO_PRICES: Record<Exclude<FuelType, 'FLEX'>, string> = {
  GASOLINA: '6,00',
  ETANOL: '4,00',
  DIESEL: '6,20',
};

@Component({
  selector: 'app-calculator',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-[20px] lg:gap-[32px]">
      <!-- Cabeçalho da página -->
      <div class="flex flex-col gap-[4px] lg:gap-[6px]">
        <h1 class="text-[24px] font-semibold leading-[1.35] text-[#f4f6f8] lg:text-[32px]">
          <span class="lg:hidden">Cada quilômetro conta.</span>
          <span class="hidden lg:inline">Calculadora de viagem</span>
        </h1>
        <p class="text-[13px] font-normal leading-[1.4] text-[#9aa4b2] lg:text-[14px]">
          <span class="lg:hidden">Planeje a viagem. Conheça o custo.</span>
          <span class="hidden lg:inline">Planeje o caminho. Saiba quanto vai gastar.</span>
        </p>
      </div>

      @if (!selectedVehicle()) {
        <!-- Estado sem veículos -->
        <div
          class="flex flex-col items-center gap-[16px] rounded-[20px] border border-[#2a3038] bg-[#181b20] px-[24px] py-[44px] text-center"
        >
          <div class="flex h-[48px] w-[48px] items-center justify-center rounded-[12px] bg-[#102c25]">
            <img
              src="icons/car-active.svg"
              alt=""
              width="22"
              height="22"
              class="h-[22px] w-[22px] shrink-0 block"
            />
          </div>
          <div class="flex flex-col gap-[6px]">
            <h2 class="text-[18px] font-semibold text-[#f4f6f8]">Cadastre um veículo para começar</h2>
            <p class="max-w-[360px] text-[13px] text-[#9aa4b2]">
              Adicione seu carro com o consumo médio real para calcular gastos de viagens e abastecimentos.
            </p>
          </div>
          <a
            routerLink="/veiculos/novo"
            class="inline-flex items-center gap-[8px] rounded-[12px] bg-[#10b981] px-[20px] py-[12px] text-[14px] font-semibold text-[#0f1115] transition-colors hover:bg-[#14c98d]"
          >
            <img
              src="icons/plus-dark.svg"
              alt=""
              width="18"
              height="18"
              class="h-[18px] w-[18px] shrink-0 block"
            />
            <span>Novo Veículo</span>
          </a>
        </div>
      } @else {
        @let vehicle = selectedVehicle()!;

        <!-- Grid principal: Mobile 1 coluna, Desktop 2 colunas (Web · Calculadora) -->
        <div class="grid grid-cols-1 items-start gap-[20px] lg:grid-cols-[minmax(0,1.34fr)_minmax(0,1fr)] lg:gap-[24px]">
          <!-- Coluna 01: Dados da viagem -->
          <section
            class="flex flex-col gap-[20px] lg:rounded-[20px] lg:border lg:border-[#2a3038] lg:bg-[#181b20] lg:p-[24px]"
          >
            <div class="hidden items-center gap-[10px] lg:flex">
              <span class="text-[12px] font-semibold leading-[1.4] text-[#73ddb7]">01</span>
              <h2 class="text-[18px] font-semibold leading-[1.4] text-[#f4f6f8]">
                Dados da viagem
              </h2>
            </div>

            <!-- Seletor de veículo -->
            <div class="relative" #dropdownHost>
              <button
                type="button"
                (click)="toggleDropdown()"
                class="flex w-full cursor-pointer flex-col gap-[12px] rounded-[16px] border border-[#2a3038] bg-[#181b20] p-[16px] text-left transition-colors hover:border-[#3b4452] lg:bg-[#111419]"
                [class.border-[#10b981]]="dropdownOpen()"
                [attr.aria-expanded]="dropdownOpen()"
                aria-haspopup="listbox"
              >
                <div class="flex w-full items-center gap-[10px]">
                  <img
                    src="icons/car-active.svg"
                    alt=""
                    width="22"
                    height="22"
                    class="h-[22px] w-[22px] shrink-0 block"
                  />
                  <div class="flex min-w-0 flex-1 flex-col gap-[2px]">
                    <span class="truncate text-[14px] font-semibold leading-[1.4] text-[#f4f6f8]">
                      {{ vehicle.nome }}
                    </span>
                    <span class="text-[11px] font-normal leading-[1.4] text-[#9aa4b2]">
                      {{ fuelLabels[vehicle.tipoCombustivel] }} ·
                      {{ vehicle.tipoCombustivel === 'FLEX' ? 'médias salvas' : 'média salva' }}
                    </span>
                  </div>
                  <img
                    src="icons/chevron.svg"
                    alt=""
                    width="20"
                    height="20"
                    class="h-[20px] w-[20px] shrink-0 block transition-transform duration-200"
                    [class.rotate-180]="dropdownOpen()"
                  />
                </div>

                <!-- Badges dinâmicos de média -->
                <div class="flex flex-wrap items-center gap-[6px]">
                  @for (badge of vehicleBadges(); track badge) {
                    <span
                      class="rounded-[6px] bg-[#102c25] px-[8px] py-[4px] text-[10px] font-semibold leading-[1.4] text-[#73ddb7]"
                    >
                      {{ badge }}
                    </span>
                  }
                </div>
              </button>

              @if (dropdownOpen()) {
                <div
                  class="absolute left-0 right-0 top-[calc(100%+8px)] z-30 flex flex-col gap-[4px] rounded-[14px] border border-[#2a3038] bg-[#181b20] p-[8px] shadow-2xl"
                  role="listbox"
                >
                  @for (item of storage.vehicles(); track item.id) {
                    @let isActive = item.id === vehicle.id;
                    <button
                      type="button"
                      role="option"
                      [attr.aria-selected]="isActive"
                      (click)="onSelectVehicle(item)"
                      class="flex w-full cursor-pointer items-center justify-between gap-[10px] rounded-[10px] px-[12px] py-[10px] text-left transition-colors"
                      [class]="
                        isActive
                          ? 'bg-[#102c25] text-[#f4f6f8]'
                          : 'hover:bg-[#232830] text-[#f4f6f8]'
                      "
                    >
                      <div class="flex min-w-0 flex-1 flex-col gap-[3px]">
                        <div class="flex items-center gap-[8px]">
                          <span class="truncate text-[13px] font-semibold">{{ item.nome }}</span>
                          <span
                            class="rounded-[5px] px-[6px] py-[2px] text-[10px] font-medium"
                            [class]="
                              isActive
                                ? 'bg-[#10b981]/20 text-[#73ddb7]'
                                : 'bg-[#252a32] text-[#9aa4b2]'
                            "
                          >
                            {{ fuelLabels[item.tipoCombustivel] }}
                          </span>
                        </div>
                        <span class="text-[11px] text-[#9aa4b2]">
                          {{ getBadges(item).join(' · ') }}
                        </span>
                      </div>
                      @if (isActive) {
                        <img
                          src="icons/check-accent.svg"
                          alt=""
                          width="16"
                          height="16"
                          class="h-[16px] w-[16px] shrink-0 block"
                        />
                      }
                    </button>
                  }
                </div>
              }
            </div>

            <!-- Botão + Novo veículo -->
            <a
              routerLink="/veiculos/novo"
              class="inline-flex w-fit items-center gap-[6px] py-[4px] text-[12px] font-medium leading-[1.4] text-[#73ddb7] transition-opacity hover:opacity-85"
            >
              <img
                src="icons/plus-accent.svg"
                alt=""
                width="15"
                height="15"
                class="h-[15px] w-[15px] shrink-0 block"
              />
              <span>Novo veículo</span>
            </a>

            <!-- Distância percorrida -->
            <div class="flex flex-col gap-[8px]">
              <label
                for="distancia-km"
                class="text-[13px] font-medium leading-[1.4] text-[#f4f6f8]"
              >
                Distância percorrida
              </label>
              <div
                class="flex items-center gap-[10px] rounded-[12px] border border-[#2a3038] bg-[#181b20] px-[16px] py-[12px] transition-colors focus-within:border-[#10b981] lg:bg-[#111419]"
              >
                <img
                  src="icons/road-muted.svg"
                  alt=""
                  width="20"
                  height="20"
                  class="h-[20px] w-[20px] shrink-0 block"
                />
                <input
                  id="distancia-km"
                  type="text"
                  inputmode="decimal"
                  [value]="distanciaInput()"
                  (input)="distanciaInput.set(getInputValue($event)); clearManualError()"
                  placeholder="300"
                  class="w-full min-w-0 flex-1 bg-transparent text-[26px] font-semibold leading-[1.3] text-[#f4f6f8] placeholder-[#4b5563] outline-none"
                />
                <span class="shrink-0 text-[14px] font-normal text-[#9aa4b2]">km</span>
              </div>
            </div>

            <!-- Abastecimentos no período -->
            <div class="flex flex-col gap-[12px]">
              <div class="flex items-center justify-between gap-[10px]">
                <h3 class="text-[15px] font-semibold leading-[1.4] text-[#f4f6f8]">
                  Abastecimentos no período
                </h3>
                <span
                  class="rounded-[6px] bg-[#102c25] px-[8px] py-[4px] text-[10px] font-semibold leading-[1.4] text-[#73ddb7]"
                >
                  {{ vehicle.tipoCombustivel === 'FLEX' ? 'Flex' : '1 combustível' }}
                </span>
              </div>

              @if (vehicle.tipoCombustivel === 'FLEX') {
                <div class="grid grid-cols-1 gap-[10px] lg:grid-cols-2 lg:gap-[12px]">
                  <!-- Card Etanol -->
                  <div
                    class="flex flex-col gap-[12px] rounded-[14px] border border-transparent bg-[#181b20] p-[14px] transition-opacity lg:border-[#2a3038] lg:bg-[#111419]"
                    [class.opacity-70]="qtdEtanol() === 0"
                  >
                    <div class="flex items-center gap-[10px]">
                      <img
                        src="icons/drop-etanol.svg"
                        alt=""
                        width="18"
                        height="18"
                        class="h-[18px] w-[18px] shrink-0 block"
                      />
                      <span class="flex-1 text-[14px] font-medium leading-[1.4] text-[#f4f6f8]">
                        Etanol
                      </span>
                      <div class="flex items-center gap-[10px]">
                        <button
                          type="button"
                          (click)="changeEtanol(-1)"
                          [disabled]="qtdEtanol() === 0"
                          class="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[7px] bg-[#2a3038] transition-colors hover:bg-[#353d47] disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Diminuir abastecimentos de Etanol"
                        >
                          <img
                            src="icons/minus.svg"
                            alt=""
                            width="14"
                            height="14"
                            class="h-[14px] w-[14px] shrink-0 block"
                          />
                        </button>
                        <span
                          class="min-w-[24px] text-center text-[13px] font-semibold leading-[1.4] text-[#f4f6f8]"
                        >
                          {{ qtdEtanol() }}x
                        </span>
                        <button
                          type="button"
                          (click)="changeEtanol(1)"
                          class="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[7px] bg-[#2a3038] transition-colors hover:bg-[#353d47]"
                          aria-label="Aumentar abastecimentos de Etanol"
                        >
                          <img
                            src="icons/plus-white.svg"
                            alt=""
                            width="14"
                            height="14"
                            class="h-[14px] w-[14px] shrink-0 block"
                          />
                        </button>
                      </div>
                    </div>

                    <div
                      class="flex items-center justify-between gap-[10px] lg:flex-col lg:items-start lg:gap-[8px]"
                    >
                      <label
                        for="preco-etanol"
                        class="text-[11px] font-normal leading-[1.4] text-[#9aa4b2]"
                      >
                        {{ qtdEtanol() === 0 ? 'Não utilizado (0x)' : 'Preço médio / litro' }}
                      </label>
                      <div
                        class="flex items-center gap-[6px] rounded-[8px] border border-[#2a3038] bg-[#111419] px-[10px] py-[8px] transition-all lg:w-full lg:justify-between"
                        [class]="
                          qtdEtanol() === 0
                            ? 'cursor-not-allowed border-[#232830] bg-[#0f1115] opacity-45'
                            : 'focus-within:border-[#10b981]'
                        "
                      >
                        <span class="text-[11px] font-normal text-[#9aa4b2]">R$</span>
                        <input
                          id="preco-etanol"
                          type="text"
                          inputmode="decimal"
                          [disabled]="qtdEtanol() === 0"
                          [value]="precoEtanolInput()"
                          (input)="precoEtanolInput.set(getInputValue($event)); clearManualError()"
                          placeholder="4,00"
                          class="w-[62px] bg-transparent text-right text-[17px] font-medium leading-[1.3] text-[#f4f6f8] placeholder-[#4b5563] outline-none disabled:cursor-not-allowed disabled:text-[#69727e] lg:w-full"
                        />
                      </div>
                    </div>
                  </div>

                  <!-- Card Gasolina -->
                  <div
                    class="flex flex-col gap-[12px] rounded-[14px] border border-transparent bg-[#181b20] p-[14px] transition-opacity lg:border-[#2a3038] lg:bg-[#111419]"
                    [class.opacity-70]="qtdGasolina() === 0"
                  >
                    <div class="flex items-center gap-[10px]">
                      <img
                        src="icons/drop-gasolina.svg"
                        alt=""
                        width="18"
                        height="18"
                        class="h-[18px] w-[18px] shrink-0 block"
                      />
                      <span class="flex-1 text-[14px] font-medium leading-[1.4] text-[#f4f6f8]">
                        Gasolina
                      </span>
                      <div class="flex items-center gap-[10px]">
                        <button
                          type="button"
                          (click)="changeGasolina(-1)"
                          [disabled]="qtdGasolina() === 0"
                          class="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[7px] bg-[#2a3038] transition-colors hover:bg-[#353d47] disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label="Diminuir abastecimentos de Gasolina"
                        >
                          <img
                            src="icons/minus.svg"
                            alt=""
                            width="14"
                            height="14"
                            class="h-[14px] w-[14px] shrink-0 block"
                          />
                        </button>
                        <span
                          class="min-w-[24px] text-center text-[13px] font-semibold leading-[1.4] text-[#f4f6f8]"
                        >
                          {{ qtdGasolina() }}x
                        </span>
                        <button
                          type="button"
                          (click)="changeGasolina(1)"
                          class="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[7px] bg-[#2a3038] transition-colors hover:bg-[#353d47]"
                          aria-label="Aumentar abastecimentos de Gasolina"
                        >
                          <img
                            src="icons/plus-white.svg"
                            alt=""
                            width="14"
                            height="14"
                            class="h-[14px] w-[14px] shrink-0 block"
                          />
                        </button>
                      </div>
                    </div>

                    <div
                      class="flex items-center justify-between gap-[10px] lg:flex-col lg:items-start lg:gap-[8px]"
                    >
                      <label
                        for="preco-gasolina"
                        class="text-[11px] font-normal leading-[1.4] text-[#9aa4b2]"
                      >
                        {{ qtdGasolina() === 0 ? 'Não utilizado (0x)' : 'Preço médio / litro' }}
                      </label>
                      <div
                        class="flex items-center gap-[6px] rounded-[8px] border border-[#2a3038] bg-[#111419] px-[10px] py-[8px] transition-all lg:w-full lg:justify-between"
                        [class]="
                          qtdGasolina() === 0
                            ? 'cursor-not-allowed border-[#232830] bg-[#0f1115] opacity-45'
                            : 'focus-within:border-[#10b981]'
                        "
                      >
                        <span class="text-[11px] font-normal text-[#9aa4b2]">R$</span>
                        <input
                          id="preco-gasolina"
                          type="text"
                          inputmode="decimal"
                          [disabled]="qtdGasolina() === 0"
                          [value]="precoGasolinaInput()"
                          (input)="
                            precoGasolinaInput.set(getInputValue($event)); clearManualError()
                          "
                          placeholder="6,00"
                          class="w-[62px] bg-transparent text-right text-[17px] font-medium leading-[1.3] text-[#f4f6f8] placeholder-[#4b5563] outline-none disabled:cursor-not-allowed disabled:text-[#69727e] lg:w-full"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <p class="text-[11px] font-normal leading-[1.4] text-[#9aa4b2]">
                  Informe quantas vezes abasteceu com cada combustível.
                </p>
              } @else {
                <!-- Card único para Monocombustível -->
                <div
                  class="flex flex-col gap-[12px] rounded-[14px] border border-transparent bg-[#181b20] p-[14px] lg:border-[#2a3038] lg:bg-[#111419]"
                >
                  <div class="flex items-center gap-[10px]">
                    <img
                      [src]="getMonoDropIcon(vehicle.tipoCombustivel)"
                      alt=""
                      width="18"
                      height="18"
                      class="h-[18px] w-[18px] shrink-0 block"
                    />
                    <span class="flex-1 text-[14px] font-medium leading-[1.4] text-[#f4f6f8]">
                      {{ fuelLabels[vehicle.tipoCombustivel] }}
                    </span>
                  </div>

                  <div class="flex items-center justify-between gap-[10px]">
                    <label
                      for="preco-mono"
                      class="text-[11px] font-normal leading-[1.4] text-[#9aa4b2]"
                    >
                      Valor do litro
                    </label>
                    <div
                      class="flex items-center gap-[6px] rounded-[8px] border border-[#2a3038] bg-[#111419] px-[10px] py-[8px] transition-colors focus-within:border-[#10b981]"
                    >
                      <span class="text-[11px] font-normal text-[#9aa4b2]">R$</span>
                      <input
                        id="preco-mono"
                        type="text"
                        inputmode="decimal"
                        [value]="precoMonoInput()"
                        (input)="precoMonoInput.set(getInputValue($event)); clearManualError()"
                        placeholder="6,20"
                        class="w-[70px] bg-transparent text-right text-[17px] font-medium leading-[1.3] text-[#f4f6f8] placeholder-[#4b5563] outline-none"
                      />
                    </div>
                  </div>
                </div>
              }
            </div>

            <!-- Validação inline -->
            @if (activeError()) {
              <div
                class="flex items-center gap-[10px] rounded-[12px] border border-[#7f1d1d] bg-[#2a1215] px-[14px] py-[11px] text-[12px] text-[#fca5a5]"
                role="alert"
              >
                <span class="font-bold">!</span>
                <span>{{ activeError() }}</span>
              </div>
            }

            <!-- Botão Calcular Gasto Total -->
            <button
              type="button"
              (click)="onCalculateClick()"
              class="flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-[12px] bg-[#10b981] py-[14px] text-[14px] font-semibold leading-[1.4] text-[#0f1115] transition-all hover:bg-[#14c98d] active:scale-[0.99]"
            >
              <img
                src="icons/calc-dark.svg"
                alt=""
                width="18"
                height="18"
                class="h-[18px] w-[18px] shrink-0 block"
              />
              <span>Calcular Gasto Total</span>
            </button>
          </section>

          <!-- Coluna 02: Resultado da viagem -->
          <section #resultSection class="flex flex-col gap-[12px] lg:gap-[16px]">
            <div class="hidden items-center gap-[10px] lg:flex">
              <span class="text-[12px] font-semibold leading-[1.4] text-[#73ddb7]">02</span>
              <h2 class="text-[18px] font-semibold leading-[1.4] text-[#f4f6f8]">
                Resultado da viagem
              </h2>
            </div>

            <!-- Card principal de custo -->
            <div
              class="flex flex-col gap-[16px] rounded-[18px] border border-[#255244] bg-[#102c25] p-[20px] transition-all lg:py-[28px]"
              [class.ring-2]="resultPulse()"
              [class.ring-[#10b981]/60]="resultPulse()"
            >
              <div class="flex items-center justify-between gap-[10px]">
                <span class="text-[10px] font-semibold tracking-wider text-[#73ddb7]">
                  CUSTO TOTAL DA VIAGEM
                </span>
                @if (outcome().valid) {
                  <img
                    src="icons/check-accent.svg"
                    alt=""
                    width="16"
                    height="16"
                    class="h-[16px] w-[16px] shrink-0 block"
                  />
                }
              </div>

              @if (outcome().result; as res) {
                <p
                  class="text-[38px] font-semibold leading-[1.2] tracking-tight text-[#10b981] lg:text-[52px]"
                >
                  {{ formatCurrencyValue(res.custoTotal) }}
                </p>

                <div class="flex items-center justify-between gap-[10px] text-[12px] font-medium">
                  <span class="text-[#f4f6f8]">{{ formatDistance(res.distanciaKm) }} km</span>
                  <span class="text-[#73ddb7]">
                    {{ formatCurrencyValue(res.custoPorKm) }} / km
                  </span>
                </div>
              } @else {
                <p class="text-[34px] font-semibold leading-[1.2] text-[#73ddb7]/50 lg:text-[46px]">
                  R$ --,--
                </p>
                <p class="text-[12px] text-[#9aa4b2]">
                  Preencha os campos acima para visualizar o custo da viagem.
                </p>
              }
            </div>

            <!-- Detalhamento técnico (3 mini-cards) -->
            <div class="grid grid-cols-3 gap-[6px]">
              <div class="flex flex-col gap-[4px] rounded-[10px] bg-[#181b20] p-[10px] lg:py-[16px]">
                <div class="text-[10px] font-medium leading-[1.35] text-[#9aa4b2]">
                  @if (vehicle.tipoCombustivel === 'FLEX') {
                    <p class="m-0">Preço médio</p>
                    <p class="m-0">ponderado</p>
                  } @else {
                    <p class="m-0">Preço</p>
                    <p class="m-0">do litro</p>
                  }
                </div>
                <p class="text-[21px] font-semibold leading-[1.4] text-[#f4f6f8]">
                  {{ outcome().result ? formatNum(outcome().result!.precoMedio) : '--' }}
                </p>
                <span class="text-[10px] font-normal text-[#9aa4b2]">R$ / L</span>
              </div>

              <div class="flex flex-col gap-[4px] rounded-[10px] bg-[#181b20] p-[10px] lg:py-[16px]">
                <div class="text-[10px] font-medium leading-[1.35] text-[#9aa4b2]">
                  @if (vehicle.tipoCombustivel === 'FLEX') {
                    <p class="m-0">Consumo médio</p>
                    <p class="m-0">ponderado</p>
                  } @else {
                    <p class="m-0">Consumo</p>
                    <p class="m-0">médio</p>
                  }
                </div>
                <p class="text-[21px] font-semibold leading-[1.4] text-[#f4f6f8]">
                  {{ outcome().result ? formatNum(outcome().result!.mediaPonderadaKmL) : '--' }}
                </p>
                <span class="text-[10px] font-normal text-[#9aa4b2]">km/L</span>
              </div>

              <div class="flex flex-col gap-[4px] rounded-[10px] bg-[#181b20] p-[10px] lg:py-[16px]">
                <div class="text-[10px] font-medium leading-[1.35] text-[#9aa4b2]">
                  <p class="m-0">Litros</p>
                  <p class="m-0">consumidos</p>
                </div>
                <p class="text-[21px] font-semibold leading-[1.4] text-[#f4f6f8]">
                  {{ outcome().result ? formatLitersValue(outcome().result!.litrosConsumidos) : '--' }}
                </p>
                <span class="text-[10px] font-normal text-[#9aa4b2]">litros</span>
              </div>
            </div>

            @if (vehicle.tipoCombustivel === 'FLEX') {
              <p class="text-[10px] font-normal leading-[1.4] text-[#9aa4b2]">
                Médias ponderadas pela quantidade de abastecimentos.
              </p>
            }

            <!-- Botão Salvar no Histórico -->
            <button
              type="button"
              (click)="onSaveHistory()"
              [disabled]="!outcome().valid"
              class="flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-[12px] border border-[#2a3038] bg-[#181b20] py-[14px] text-[14px] font-semibold leading-[1.4] text-[#f4f6f8] transition-colors hover:border-[#3b4452] hover:bg-[#1f242c] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <img
                src="icons/save.svg"
                alt=""
                width="18"
                height="18"
                class="h-[18px] w-[18px] shrink-0 block"
              />
              <span>Salvar no Histórico</span>
            </button>

            <!-- Card explicativo Desktop (Web · Calculadora) -->
            <div class="hidden flex-col gap-[12px] rounded-[16px] bg-[#181b20] p-[20px] lg:flex">
              <div class="flex items-center gap-[10px]">
                <img
                  src="icons/info-accent.svg"
                  alt=""
                  width="18"
                  height="18"
                  class="h-[18px] w-[18px] shrink-0 block"
                />
                <h3 class="text-[13px] font-semibold leading-[1.4] text-[#f4f6f8]">
                  Uma estimativa, sem mistério
                </h3>
              </div>
              <p class="text-[12px] font-normal leading-[1.4] text-[#9aa4b2]">
                {{
                  vehicle.tipoCombustivel === 'FLEX'
                    ? 'O preço e o consumo são ponderados pela quantidade de abastecimentos de cada combustível.'
                    : 'O total divide a distância pelo consumo do veículo e multiplica pelo preço do litro.'
                }}
              </p>
              <div class="flex flex-col gap-[4px] rounded-[10px] bg-[#111419] p-[12px]">
                <p class="text-[11px] font-medium leading-[1.4] text-[#f4f6f8]">
                  Distância ÷ consumo médio × preço médio
                </p>
                @if (outcome().result; as res) {
                  <p class="text-[10px] font-normal leading-[1.4] text-[#9aa4b2]">
                    {{ formatDistance(res.distanciaKm) }} km ÷
                    {{ formatNum(res.mediaPonderadaKmL) }} km/L × R$
                    {{ formatNum(res.precoMedio) }}/L
                  </p>
                }
              </div>
              <p class="text-[10px] font-normal leading-[1.4] text-[#9aa4b2]">
                O cálculo usa as médias sem arredondamento.
              </p>
            </div>
          </section>
        </div>

        <!-- Seção inferior Desktop (Web · Calculadora: Da garagem ao destino) -->
        <section class="hidden flex-col gap-[20px] rounded-[18px] bg-[#181b20] p-[24px] lg:flex">
          <div class="flex items-center justify-between gap-[10px]">
            <h2 class="text-[17px] font-semibold leading-[1.4] text-[#f4f6f8]">
              Da garagem ao destino
            </h2>
            <span class="text-[10px] font-medium tracking-wider text-[#9aa4b2]">
              TRÊS PASSOS SIMPLES
            </span>
          </div>
          <div class="grid grid-cols-3 gap-[24px]">
            <div class="flex flex-col gap-[6px]">
              <span class="text-[11px] font-semibold text-[#73ddb7]">01</span>
              <p class="text-[14px] font-medium text-[#f4f6f8]">Escolha seu veículo</p>
              <p class="text-[12px] font-normal text-[#9aa4b2]">
                As médias salvas entram no cálculo.
              </p>
            </div>
            <div class="flex flex-col gap-[6px]">
              <span class="text-[11px] font-semibold text-[#73ddb7]">02</span>
              <p class="text-[14px] font-medium text-[#f4f6f8]">Informe o percurso</p>
              <p class="text-[12px] font-normal text-[#9aa4b2]">
                Adicione a distância e os abastecimentos.
              </p>
            </div>
            <div class="flex flex-col gap-[6px]">
              <span class="text-[11px] font-semibold text-[#73ddb7]">03</span>
              <p class="text-[14px] font-medium text-[#f4f6f8]">Acompanhe os gastos</p>
              <p class="text-[12px] font-normal text-[#9aa4b2]">
                Salve o resultado para consultar depois.
              </p>
            </div>
          </div>
        </section>
      }
    </div>
  `,
})
export class CalculatorComponent {
  readonly storage = inject(FuelStorageService);
  private readonly toast = inject(ToastService);

  private readonly dropdownHost = viewChild<ElementRef<HTMLElement>>('dropdownHost');
  private readonly resultSection = viewChild<ElementRef<HTMLElement>>('resultSection');

  readonly fuelLabels = FUEL_LABELS;
  readonly selectedVehicle = this.storage.selectedVehicle;

  readonly dropdownOpen = signal(false);
  readonly distanciaInput = signal('300');

  // Entradas FLEX
  readonly qtdEtanol = signal(2);
  readonly precoEtanolInput = signal('4,00');
  readonly qtdGasolina = signal(1);
  readonly precoGasolinaInput = signal('6,00');

  // Entrada Monocombustível
  readonly precoMonoInput = signal('6,20');

  readonly submittedValidation = signal(false);
  readonly resultPulse = signal(false);

  private lastFuelType: FuelType | null = null;

  constructor() {
    effect(() => {
      const current = this.selectedVehicle();
      if (!current) return;
      if (current.tipoCombustivel !== this.lastFuelType) {
        this.lastFuelType = current.tipoCombustivel;
        if (current.tipoCombustivel !== 'FLEX') {
          this.precoMonoInput.set(DEFAULT_MONO_PRICES[current.tipoCombustivel]);
        }
        this.submittedValidation.set(false);
      }
    });
  }

  readonly vehicleBadges = computed(() => {
    const v = this.selectedVehicle();
    return v ? getVehicleConsumptionBadges(v) : [];
  });

  readonly outcome = computed(() => {
    const vehicle = this.selectedVehicle();
    if (!vehicle) {
      return { valid: false, error: 'Selecione um veículo.' };
    }

    const distanciaKm = parseLocaleNumber(this.distanciaInput());

    if (vehicle.tipoCombustivel === 'FLEX') {
      return calculateTripCost({
        vehicle,
        distanciaKm,
        qtdEtanol: this.qtdEtanol(),
        precoEtanol: parseLocaleNumber(this.precoEtanolInput()),
        qtdGasolina: this.qtdGasolina(),
        precoGasolina: parseLocaleNumber(this.precoGasolinaInput()),
      });
    }

    return calculateTripCost({
      vehicle,
      distanciaKm,
      precoLitro: parseLocaleNumber(this.precoMonoInput()),
    });
  });

  readonly activeError = computed(() => {
    const current = this.outcome();
    if (current.valid) return null;
    // Mostra imediatamente erros críticos (0 abastecimentos ou distância <= 0) ou após clique em Calcular
    const vehicle = this.selectedVehicle();
    const isZeroRefuels =
      vehicle?.tipoCombustivel === 'FLEX' && this.qtdEtanol() + this.qtdGasolina() === 0;
    if (this.submittedValidation() || isZeroRefuels) {
      return current.error ?? 'Verifique os valores informados.';
    }
    return null;
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const host = this.dropdownHost()?.nativeElement;
    if (this.dropdownOpen() && host && !host.contains(event.target as Node)) {
      this.dropdownOpen.set(false);
    }
  }

  toggleDropdown(): void {
    this.dropdownOpen.update((open) => !open);
  }

  onSelectVehicle(vehicle: Vehicle): void {
    this.storage.selectVehicle(vehicle.id);
    this.dropdownOpen.set(false);
    this.submittedValidation.set(false);
  }

  changeEtanol(delta: number): void {
    this.qtdEtanol.update((v) => Math.max(0, v + delta));
    this.clearManualError();
  }

  changeGasolina(delta: number): void {
    this.qtdGasolina.update((v) => Math.max(0, v + delta));
    this.clearManualError();
  }

  clearManualError(): void {
    if (this.submittedValidation()) {
      this.submittedValidation.set(false);
    }
  }

  onCalculateClick(): void {
    this.submittedValidation.set(true);
    const current = this.outcome();
    if (!current.valid) {
      this.toast.show(current.error ?? 'Verifique os campos obrigatórios.', 'error');
      return;
    }

    this.resultPulse.set(true);
    setTimeout(() => this.resultPulse.set(false), 600);

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      this.resultSection()?.nativeElement.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }
  }

  onSaveHistory(): void {
    this.submittedValidation.set(true);
    const vehicle = this.selectedVehicle();
    const current = this.outcome();

    if (!vehicle || !current.valid || !current.result) {
      this.toast.show(current.error ?? 'Calcule um trajeto válido antes de salvar.', 'error');
      return;
    }

    const res = current.result;
    this.storage.addHistoryEntry({
      vehicleId: vehicle.id,
      vehicleNome: vehicle.nome,
      tipoCombustivel: vehicle.tipoCombustivel,
      distanciaKm: res.distanciaKm,
      qtdEtanol: vehicle.tipoCombustivel === 'FLEX' ? this.qtdEtanol() : undefined,
      precoEtanol:
        vehicle.tipoCombustivel === 'FLEX'
          ? parseLocaleNumber(this.precoEtanolInput())
          : undefined,
      qtdGasolina: vehicle.tipoCombustivel === 'FLEX' ? this.qtdGasolina() : undefined,
      precoGasolina:
        vehicle.tipoCombustivel === 'FLEX'
          ? parseLocaleNumber(this.precoGasolinaInput())
          : undefined,
      precoLitro:
        vehicle.tipoCombustivel !== 'FLEX' ? parseLocaleNumber(this.precoMonoInput()) : undefined,
      precoMedio: res.precoMedio,
      mediaPonderadaKmL: res.mediaPonderadaKmL,
      litrosConsumidos: res.litrosConsumidos,
      custoTotal: res.custoTotal,
      custoPorKm: res.custoPorKm,
      resumoAbastecimentos: res.resumoAbastecimentos,
    });

    this.toast.show(`Cálculo de ${formatCurrency(res.custoTotal)} salvo no histórico!`);
  }

  getInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  getBadges(vehicle: Vehicle): string[] {
    return getVehicleConsumptionBadges(vehicle);
  }

  getMonoDropIcon(fuel: FuelType): string {
    if (fuel === 'ETANOL') return 'icons/drop-etanol.svg';
    if (fuel === 'DIESEL') return 'icons/drop-diesel.svg';
    return 'icons/drop-gasolina.svg';
  }

  formatCurrencyValue(val: number): string {
    return formatCurrency(val);
  }

  formatNum(val: number): string {
    return formatPtBrNumber(val, 2);
  }

  formatLitersValue(val: number): string {
    return formatLiters(val);
  }

  formatDistance(val: number): string {
    return val.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  }
}
