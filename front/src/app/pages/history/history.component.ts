import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FUEL_LABELS, HistoryEntry } from '../../models/fuel.models';
import { FuelStorageService } from '../../services/fuel-storage.service';
import { ToastService } from '../../services/toast.service';
import { formatCurrency, formatPtBrNumber } from '../../utils/fuel-calculator';

interface MonthOption {
  key: string;
  label: string;
}

interface VehicleBreakdown {
  nome: string;
  total: number;
  percent: number;
}

const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const SHORT_MONTHS = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-').map(Number);
  return `${MONTH_NAMES[(month || 1) - 1]} ${year}`;
}

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-[22px] lg:gap-[32px]">
      <!-- Título -->
      <div class="flex flex-col gap-[6px]">
        <h1 class="text-[28px] font-semibold leading-[1.3] text-[#f4f6f8] lg:text-[32px]">
          <span class="lg:hidden">Seu histórico</span>
          <span class="hidden lg:inline">Histórico de gastos</span>
        </h1>
        <p class="text-[13px] font-normal leading-[1.4] text-[#9aa4b2] lg:text-[14px]">
          <span class="lg:hidden">Os números de cada caminho.</span>
          <span class="hidden lg:inline">Uma visão clara de cada quilômetro rodado.</span>
        </p>
      </div>

      <!-- Seletor de mês (Mobile) -->
      <div class="relative flex items-center lg:hidden">
        <img
          src="icons/calendar.svg"
          alt=""
          width="18"
          height="18"
          class="pointer-events-none absolute left-[14px] h-[18px] w-[18px] shrink-0 block"
        />
        <select
          aria-label="Filtrar histórico por período"
          [value]="selectedMonth()"
          (change)="selectedMonth.set(getSelectValue($event))"
          class="w-full cursor-pointer appearance-none rounded-[12px] border border-[#2a3038] bg-[#181b20] py-[12px] pl-[42px] pr-[40px] text-[13px] font-medium text-[#f4f6f8] outline-none transition-colors focus:border-[#10b981]"
        >
          @for (opt of monthOptions(); track opt.key) {
            <option [value]="opt.key" class="bg-[#181b20] text-[#f4f6f8]">{{ opt.label }}</option>
          }
        </select>
        <img
          src="icons/chevron.svg"
          alt=""
          width="18"
          height="18"
          class="pointer-events-none absolute right-[14px] h-[18px] w-[18px] shrink-0 block"
        />
      </div>

      <!-- Resumo Mobile (1 card esmeralda fiel ao Mobile · Histórico) -->
      <div
        class="flex flex-col gap-[16px] rounded-[18px] border border-[#255244] bg-[#102c25] p-[20px] lg:hidden"
      >
        <span class="text-[10px] font-semibold tracking-wider text-[#73ddb7]">
          {{ selectedMonth() === 'ALL' ? 'TOTAL GASTO NO HISTÓRICO' : 'TOTAL GASTO NO MÊS' }}
        </span>
        <p class="text-[36px] font-semibold leading-[1.2] text-[#10b981]">
          {{ formatMoney(totalSpent()) }}
        </p>
        <div class="flex items-center gap-[10px]">
          <img
            src="icons/road-accent.svg"
            alt=""
            width="16"
            height="16"
            class="h-[16px] w-[16px] shrink-0 block"
          />
          <span class="flex-1 text-[12px] font-medium text-[#f4f6f8]">
            {{ formatKm(totalKm()) }} km rodados
          </span>
          <span class="text-[11px] font-normal text-[#73ddb7]">
            {{ filteredEntries().length }}
            {{ filteredEntries().length === 1 ? 'registro' : 'registros' }}
          </span>
        </div>
      </div>

      <!-- Resumo Desktop (3 cards fiel ao Web · Histórico) -->
      <div class="hidden grid-cols-3 gap-[20px] lg:grid">
        <div
          class="flex flex-col gap-[12px] rounded-[16px] border border-[#255244] bg-[#102c25] p-[24px]"
        >
          <span class="text-[10px] font-semibold tracking-wider text-[#73ddb7]">
            {{ selectedMonth() === 'ALL' ? 'TOTAL GASTO' : 'TOTAL GASTO NO MÊS' }}
          </span>
          <p class="text-[34px] font-semibold leading-[1.2] text-[#10b981]">
            {{ formatMoney(totalSpent()) }}
          </p>
          <span class="text-[12px] font-normal text-[#9aa4b2]">
            {{ selectedMonthLabel() }}
          </span>
        </div>

        <div class="flex flex-col gap-[12px] rounded-[16px] bg-[#181b20] p-[24px]">
          <span class="text-[10px] font-semibold tracking-wider text-[#9aa4b2]">
            DISTÂNCIA PERCORRIDA
          </span>
          <p class="text-[34px] font-semibold leading-[1.2] text-[#f4f6f8]">
            {{ formatKm(totalKm()) }} km
          </p>
          <span class="text-[12px] font-normal text-[#9aa4b2]">Somando todos os veículos</span>
        </div>

        <div class="flex flex-col gap-[12px] rounded-[16px] bg-[#181b20] p-[24px]">
          <span class="text-[10px] font-semibold tracking-wider text-[#9aa4b2]">
            CUSTO POR QUILÔMETRO
          </span>
          <p class="text-[34px] font-semibold leading-[1.2] text-[#f4f6f8]">
            {{ formatMoney(averageCostPerKm()) }}
          </p>
          <span class="text-[12px] font-normal text-[#9aa4b2]">Média dos cálculos salvos</span>
        </div>
      </div>

      <!-- Lista Mobile -->
      <section class="flex flex-col gap-[12px] lg:hidden">
        <div class="flex items-center justify-between gap-[10px]">
          <h2 class="text-[16px] font-semibold text-[#f4f6f8]">Últimos cálculos</h2>
          <span
            class="rounded-[6px] bg-[#252a32] px-[8px] py-[4px] text-[10px] font-medium text-[#9aa4b2]"
          >
            {{ filteredEntries().length }}
          </span>
        </div>

        @if (filteredEntries().length === 0) {
          <div
            class="flex flex-col items-center gap-[12px] rounded-[14px] border border-dashed border-[#2a3038] bg-[#181b20] px-[20px] py-[36px] text-center"
          >
            <img
              src="icons/history-muted.svg"
              alt=""
              width="24"
              height="24"
              class="h-[24px] w-[24px] opacity-70"
            />
            <p class="text-[14px] font-semibold text-[#f4f6f8]">Nenhum cálculo salvo ainda</p>
            <p class="max-w-[260px] text-[12px] text-[#9aa4b2]">
              Faça um cálculo na Calculadora e toque em "Salvar no Histórico" para acompanhar seus gastos.
            </p>
            <a
              routerLink="/calculadora"
              class="mt-[4px] inline-flex items-center gap-[8px] rounded-[10px] bg-[#10b981] px-[16px] py-[10px] text-[13px] font-semibold text-[#0f1115]"
            >
              Ir para Calculadora
            </a>
          </div>
        } @else {
          @for (entry of filteredEntries(); track entry.id) {
            <article class="flex flex-col gap-[12px] rounded-[14px] bg-[#181b20] p-[16px]">
              <div class="flex items-center justify-between gap-[10px]">
                <span class="text-[10px] font-medium tracking-wide text-[#9aa4b2]">
                  {{ formatMobileDate(entry.createdAt) }}
                </span>
                <div class="flex items-center gap-[10px]">
                  <span class="text-[17px] font-semibold text-[#10b981]">
                    {{ formatMoney(entry.custoTotal) }}
                  </span>
                  <button
                    type="button"
                    (click)="deleteEntry(entry)"
                    class="flex h-[28px] w-[28px] cursor-pointer items-center justify-center rounded-[7px] text-[#9aa4b2] transition-colors hover:bg-[#2a1215] hover:text-[#f87171]"
                    [attr.aria-label]="'Excluir cálculo de ' + entry.vehicleNome"
                    title="Excluir registro"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 6h18" />
                      <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                      <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              </div>

              <div class="flex items-center gap-[10px]">
                <img
                  src="icons/car-muted.svg"
                  alt=""
                  width="20"
                  height="20"
                  class="h-[20px] w-[20px] shrink-0 block"
                />
                <div class="flex min-w-0 flex-1 flex-col gap-[3px]">
                  <span class="truncate text-[12px] font-medium text-[#f4f6f8]">
                    {{ entry.vehicleNome }}
                  </span>
                  <span class="text-[11px] text-[#9aa4b2]">
                    {{ formatKm(entry.distanciaKm) }} km &nbsp;·&nbsp;
                    {{ fuelLabels[entry.tipoCombustivel] }}
                  </span>
                </div>
              </div>

              <p class="text-[11px] font-normal text-[#9aa4b2]">
                {{ entry.resumoAbastecimentos }}
              </p>
            </article>
          }

          <p class="pt-[4px] text-center text-[11px] text-[#9aa4b2]">
            Todos os caminhos deste período estão aqui.
          </p>
        }
      </section>

      <!-- Tabela Desktop (fiel ao Web · Histórico) -->
      <section
        class="hidden flex-col overflow-hidden rounded-[18px] border border-[#2a3038] bg-[#181b20] lg:flex"
      >
        <div class="flex items-center justify-between gap-[12px] p-[24px]">
          <h2 class="flex-1 text-[18px] font-semibold text-[#f4f6f8]">Cálculos salvos</h2>
          <span
            class="rounded-[6px] bg-[#102c25] px-[10px] py-[5px] text-[11px] font-medium text-[#73ddb7]"
          >
            {{ filteredEntries().length }}
            {{ filteredEntries().length === 1 ? 'registro' : 'registros' }}
          </span>
          <div class="relative flex items-center">
            <select
              aria-label="Filtrar tabela por período"
              [value]="selectedMonth()"
              (change)="selectedMonth.set(getSelectValue($event))"
              class="cursor-pointer appearance-none rounded-[8px] border border-[#2a3038] bg-[#181b20] py-[8px] pl-[12px] pr-[30px] text-[12px] font-medium text-[#9aa4b2] outline-none transition-colors hover:border-[#3b4452] focus:border-[#10b981]"
            >
              @for (opt of monthOptions(); track opt.key) {
                <option [value]="opt.key" class="bg-[#181b20] text-[#f4f6f8]">
                  {{ opt.label }}
                </option>
              }
            </select>
            <img
              src="icons/chevron.svg"
              alt=""
              width="14"
              height="14"
              class="pointer-events-none absolute right-[10px] h-[14px] w-[14px] shrink-0 block"
            />
          </div>
        </div>

        @if (filteredEntries().length === 0) {
          <div class="flex flex-col items-center gap-[12px] border-t border-[#2a3038] px-[24px] py-[56px] text-center">
            <img
              src="icons/history-muted.svg"
              alt=""
              width="28"
              height="28"
              class="h-[28px] w-[28px] opacity-65"
            />
            <p class="text-[15px] font-semibold text-[#f4f6f8]">Nenhum cálculo registrado neste período</p>
            <p class="max-w-[360px] text-[13px] text-[#9aa4b2]">
              Use a Calculadora para estimar o custo da sua viagem e salve o resultado para acompanhar sua evolução aqui.
            </p>
            <a
              routerLink="/calculadora"
              class="mt-[4px] inline-flex items-center gap-[8px] rounded-[10px] bg-[#10b981] px-[18px] py-[10px] text-[13px] font-semibold text-[#0f1115] transition-colors hover:bg-[#14c98d]"
            >
              Ir para Calculadora
            </a>
          </div>
        } @else {
          <!-- Cabeçalho da tabela -->
          <div
            class="grid grid-cols-[132px_minmax(180px,1.2fr)_100px_minmax(200px,1.4fr)_130px_48px] items-center gap-[16px] bg-[#111419] px-[24px] py-[14px] text-[10px] font-medium tracking-wider text-[#9aa4b2]"
          >
            <span>DATA</span>
            <span>VEÍCULO</span>
            <span>DISTÂNCIA</span>
            <span>ABASTECIMENTOS</span>
            <span class="text-right">TOTAL</span>
            <span class="sr-only">Ações</span>
          </div>

          @for (entry of filteredEntries(); track entry.id) {
            <div
              class="grid grid-cols-[132px_minmax(180px,1.2fr)_100px_minmax(200px,1.4fr)_130px_48px] items-center gap-[16px] border-b border-[#2a3038] px-[24px] py-[20px] transition-colors hover:bg-[#1d2128]"
            >
              <div class="text-[12px] font-normal leading-[1.4] text-[#9aa4b2]">
                <p class="m-0">{{ formatDesktopDate(entry.createdAt) }}</p>
                <p class="m-0">{{ formatTime(entry.createdAt) }}</p>
              </div>

              <div class="flex min-w-0 flex-col gap-[4px]">
                <span class="truncate text-[13px] font-medium text-[#f4f6f8]">
                  {{ entry.vehicleNome }}
                </span>
                <span class="text-[11px] text-[#9aa4b2]">
                  {{ fuelLabels[entry.tipoCombustivel] }}
                </span>
              </div>

              <span class="text-[13px] font-medium text-[#f4f6f8]">
                {{ formatKm(entry.distanciaKm) }} km
              </span>

              <span class="truncate text-[12px] font-normal text-[#9aa4b2]">
                {{ entry.resumoAbastecimentos }}
              </span>

              <span class="text-right text-[17px] font-semibold text-[#10b981]">
                {{ formatMoney(entry.custoTotal) }}
              </span>

              <div class="flex justify-end">
                <button
                  type="button"
                  (click)="deleteEntry(entry)"
                  class="flex h-[32px] w-[32px] cursor-pointer items-center justify-center rounded-[8px] text-[#9aa4b2] transition-colors hover:bg-[#2a1215] hover:text-[#f87171]"
                  [attr.aria-label]="'Excluir cálculo de ' + entry.vehicleNome"
                  title="Excluir registro"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M3 6h18" />
                    <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                    <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  </svg>
                </button>
              </div>
            </div>
          }

          <!-- Rodapé da tabela -->
          <div class="flex items-center justify-between px-[24px] py-[16px] text-[12px]">
            <span class="text-[#9aa4b2]">
              Exibindo {{ filteredEntries().length }}
              {{ filteredEntries().length === 1 ? 'cálculo' : 'cálculos' }}
            </span>
            <span class="font-medium text-[#f4f6f8]">
              {{ formatKm(totalKm()) }} km &nbsp;·&nbsp; {{ formatMoney(totalSpent()) }}
            </span>
          </div>
        }
      </section>

      <!-- Gastos por veículo (Desktop — Web · Histórico) -->
      @if (vehicleBreakdown().length > 0) {
        <section class="hidden flex-col gap-[16px] lg:flex">
          <h2 class="text-[18px] font-semibold text-[#f4f6f8]">Gastos por veículo</h2>
          <div class="grid grid-cols-3 gap-[20px]">
            @for (item of vehicleBreakdown(); track item.nome) {
              <div class="flex flex-col gap-[14px] rounded-[14px] bg-[#181b20] p-[20px]">
                <span class="truncate text-[13px] font-medium text-[#f4f6f8]">{{ item.nome }}</span>
                <div class="flex items-baseline justify-between gap-[10px]">
                  <span class="text-[24px] font-semibold text-[#f4f6f8]">
                    {{ formatMoney(item.total) }}
                  </span>
                  <span class="text-[12px] font-medium text-[#73ddb7]">
                    {{ formatPercent(item.percent) }}%
                  </span>
                </div>
                <div class="h-[4px] w-full overflow-hidden rounded-[2px] bg-[#28322f]">
                  <div
                    class="h-[4px] rounded-[2px] bg-[#10b981] transition-all duration-300"
                    [style.width.%]="item.percent"
                  ></div>
                </div>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class HistoryComponent {
  private readonly storage = inject(FuelStorageService);
  private readonly toast = inject(ToastService);

  readonly fuelLabels = FUEL_LABELS;
  readonly selectedMonth = signal<string>('ALL');

  readonly monthOptions = computed<MonthOption[]>(() => {
    const keys = new Set<string>([getMonthKey(new Date())]);
    for (const item of this.storage.history()) {
      keys.add(getMonthKey(new Date(item.createdAt)));
    }
    const sortedKeys = Array.from(keys).sort((a, b) => b.localeCompare(a));
    return [
      { key: 'ALL', label: 'Todos os períodos' },
      ...sortedKeys.map((key) => ({ key, label: formatMonthLabel(key) })),
    ];
  });

  readonly selectedMonthLabel = computed(() => {
    const selected = this.selectedMonth();
    return selected === 'ALL' ? 'Todos os períodos' : formatMonthLabel(selected);
  });

  readonly filteredEntries = computed<HistoryEntry[]>(() => {
    const all = this.storage.history();
    const filter = this.selectedMonth();
    if (filter === 'ALL') return all;
    return all.filter((entry) => getMonthKey(new Date(entry.createdAt)) === filter);
  });

  readonly totalSpent = computed(() =>
    this.filteredEntries().reduce((sum, item) => sum + item.custoTotal, 0),
  );

  readonly totalKm = computed(() =>
    this.filteredEntries().reduce((sum, item) => sum + item.distanciaKm, 0),
  );

  readonly averageCostPerKm = computed(() => {
    const km = this.totalKm();
    return km > 0 ? this.totalSpent() / km : 0;
  });

  readonly vehicleBreakdown = computed<VehicleBreakdown[]>(() => {
    const total = this.totalSpent();
    if (total <= 0) return [];
    const map = new Map<string, number>();
    for (const item of this.filteredEntries()) {
      map.set(item.vehicleNome, (map.get(item.vehicleNome) ?? 0) + item.custoTotal);
    }
    return Array.from(map.entries())
      .map(([nome, sum]) => ({
        nome,
        total: sum,
        percent: (sum / total) * 100,
      }))
      .sort((a, b) => b.total - a.total);
  });

  deleteEntry(entry: HistoryEntry): void {
    this.storage.deleteHistoryEntry(entry.id);
    this.toast.show('Registro removido do histórico.', 'info');
  }

  getSelectValue(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }

  formatMoney(value: number): string {
    return formatCurrency(value);
  }

  formatKm(value: number): string {
    return value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  }

  formatPercent(value: number): string {
    return formatPtBrNumber(value, 1);
  }

  formatMobileDate(iso: string): string {
    const date = new Date(iso);
    const day = String(date.getDate()).padStart(2, '0');
    const month = SHORT_MONTHS[date.getMonth()];
    return `${day} ${month}  ·  ${this.formatTime(iso)}`;
  }

  formatDesktopDate(iso: string): string {
    const date = new Date(iso);
    const day = String(date.getDate()).padStart(2, '0');
    const month = SHORT_MONTHS[date.getMonth()].toLowerCase();
    return `${day} ${month} ${date.getFullYear()}`;
  }

  formatTime(iso: string): string {
    const date = new Date(iso);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
}
