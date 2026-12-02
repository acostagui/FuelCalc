import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FUEL_LABELS, FuelType, Vehicle, VehiclePayload } from '../../models/fuel.models';
import { parseLocaleNumber } from '../../utils/fuel-calculator';

const FUEL_OPTIONS: { value: FuelType; label: string }[] = [
  { value: 'FLEX', label: 'Flex' },
  { value: 'GASOLINA', label: 'Gasolina' },
  { value: 'ETANOL', label: 'Etanol' },
  { value: 'DIESEL', label: 'Diesel' },
];

@Component({
  selector: 'app-vehicle-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="onSubmit($event)" class="flex flex-col gap-[20px]" novalidate>
      <div class="flex flex-col gap-[6px]">
        <h2
          class="font-semibold leading-[1.3] text-[#f4f6f8]"
          [class]="compact() ? 'text-[24px]' : 'text-[28px]'"
        >
          {{ isEditMode() ? 'Editar veículo' : 'Novo veículo' }}
        </h2>
        <p class="text-[13px] font-normal leading-[1.4] text-[#9aa4b2]">
          {{
            isEditMode()
              ? 'Atualize o nome, combustível ou médias salvas.'
              : 'Configure uma vez. Calcule sempre.'
          }}
        </p>
      </div>

      @if (errorMessage()) {
        <div
          class="flex items-start gap-[10px] rounded-[12px] border border-[#7f1d1d] bg-[#2a1215] px-[14px] py-[12px] text-[12px] text-[#fca5a5]"
          role="alert"
        >
          <span class="font-semibold">!</span>
          <span>{{ errorMessage() }}</span>
        </div>
      }

      <div class="flex flex-col gap-[20px]">
        <!-- Nome do veículo -->
        <div class="flex flex-col gap-[8px]">
          <label
            for="vehicle-name"
            class="text-[12px] font-medium leading-[1.4] text-[#f4f6f8]"
          >
            Nome do veículo *
          </label>
          <input
            id="vehicle-name"
            type="text"
            [value]="nome()"
            (input)="nome.set(getInputValue($event)); clearError()"
            placeholder="Ex: Carro Principal (Flex)"
            maxlength="60"
            class="w-full rounded-[12px] border border-[#2a3038] bg-[#111419] px-[14px] py-[15px] text-[14px] font-normal text-[#f4f6f8] placeholder-[#69727e] outline-none transition-colors focus:border-[#10b981] lg:bg-[#111419]"
          />
        </div>

        <!-- Tipo de combustível -->
        <div class="flex flex-col gap-[10px]">
          <span class="text-[12px] font-medium leading-[1.4] text-[#f4f6f8]">
            Tipo de combustível *
          </span>
          <div class="grid grid-cols-4 gap-[6px]">
            @for (option of fuelOptions; track option.value) {
              <button
                type="button"
                (click)="selectFuelType(option.value)"
                class="cursor-pointer rounded-[10px] border py-[13px] text-[11px] leading-[1.4] transition-all"
                [class]="
                  tipoCombustivel() === option.value
                    ? 'border-[#10b981] bg-[#102c25] font-semibold text-[#73ddb7]'
                    : 'border-[#2a3038] bg-[#181b20] font-medium text-[#9aa4b2] hover:border-[#3b434f] hover:text-[#f4f6f8]'
                "
                [attr.aria-pressed]="tipoCombustivel() === option.value"
              >
                {{ option.label }}
              </button>
            }
          </div>
        </div>

        <!-- Médias de consumo -->
        <div
          class="flex flex-col gap-[16px] rounded-[16px] p-[16px]"
          [class]="compact() ? 'bg-[#111419]' : 'bg-[#181b20]'"
        >
          <div class="flex items-center gap-[10px]">
            <img
              src="icons/car-active.svg"
              alt=""
              width="20"
              height="20"
              class="h-[20px] w-[20px] shrink-0 block"
            />
            <span class="flex-1 text-[14px] font-semibold leading-[1.4] text-[#f4f6f8]">
              Consumo médio
            </span>
            <span
              class="rounded-[6px] bg-[#102c25] px-[8px] py-[4px] text-[10px] font-medium leading-[1.4] text-[#73ddb7]"
            >
              {{ activeFuelLabel() }}
            </span>
          </div>

          @if (tipoCombustivel() === 'FLEX') {
            <div class="flex flex-col gap-[8px]">
              <label
                for="media-gasolina"
                class="text-[12px] font-medium leading-[1.4] text-[#9aa4b2]"
              >
                Média na Gasolina km/L *
              </label>
              <div
                class="flex items-center gap-[10px] rounded-[10px] border border-[#2a3038] bg-[#111419] px-[12px] py-[10px] transition-colors focus-within:border-[#10b981]"
              >
                <input
                  id="media-gasolina"
                  type="text"
                  inputmode="decimal"
                  [value]="mediaGasolina()"
                  (input)="mediaGasolina.set(getInputValue($event)); clearError()"
                  placeholder="10"
                  class="w-full flex-1 bg-transparent text-[22px] font-medium leading-[1.4] text-[#f4f6f8] placeholder-[#4b5563] outline-none"
                />
                <span class="shrink-0 text-[12px] font-normal text-[#9aa4b2]">km/L</span>
              </div>
            </div>

            <div class="flex flex-col gap-[8px]">
              <label
                for="media-etanol"
                class="text-[12px] font-medium leading-[1.4] text-[#9aa4b2]"
              >
                Média no Etanol km/L *
              </label>
              <div
                class="flex items-center gap-[10px] rounded-[10px] border border-[#2a3038] bg-[#111419] px-[12px] py-[10px] transition-colors focus-within:border-[#10b981]"
              >
                <input
                  id="media-etanol"
                  type="text"
                  inputmode="decimal"
                  [value]="mediaEtanol()"
                  (input)="mediaEtanol.set(getInputValue($event)); clearError()"
                  placeholder="5"
                  class="w-full flex-1 bg-transparent text-[22px] font-medium leading-[1.4] text-[#f4f6f8] placeholder-[#4b5563] outline-none"
                />
                <span class="shrink-0 text-[12px] font-normal text-[#9aa4b2]">km/L</span>
              </div>
            </div>

            <p class="text-[11px] font-normal leading-[1.4] text-[#9aa4b2]">
              Para veículos Flex, preencha as duas médias.
            </p>
          } @else {
            <div class="flex flex-col gap-[8px]">
              <label
                for="media-unica"
                class="text-[12px] font-medium leading-[1.4] text-[#9aa4b2]"
              >
                Média km/L *
              </label>
              <div
                class="flex items-center gap-[10px] rounded-[10px] border border-[#2a3038] bg-[#111419] px-[12px] py-[10px] transition-colors focus-within:border-[#10b981]"
              >
                <input
                  id="media-unica"
                  type="text"
                  inputmode="decimal"
                  [value]="mediaUnica()"
                  (input)="mediaUnica.set(getInputValue($event)); clearError()"
                  placeholder="11,5"
                  class="w-full flex-1 bg-transparent text-[22px] font-medium leading-[1.4] text-[#f4f6f8] placeholder-[#4b5563] outline-none"
                />
                <span class="shrink-0 text-[12px] font-normal text-[#9aa4b2]">km/L</span>
              </div>
            </div>
          }
        </div>

        <!-- Orientação -->
        <div class="flex items-center gap-[10px]">
          <img
            src="icons/info-accent.svg"
            alt=""
            width="18"
            height="18"
            class="h-[18px] w-[18px] shrink-0 block"
          />
          <p class="flex-1 text-[12px] font-normal leading-[1.4] text-[#9aa4b2]">
            Use o consumo real do seu veículo para uma estimativa mais precisa.
          </p>
        </div>

        <p class="text-[10px] font-normal leading-[1.4] text-[#9aa4b2]">* Campos obrigatórios</p>
      </div>

      <!-- Botões -->
      <div class="flex flex-col gap-[16px]">
        <button
          type="submit"
          class="flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-[12px] bg-[#10b981] py-[14px] text-[14px] font-semibold leading-[1.4] text-[#0f1115] transition-colors hover:bg-[#14c98d] active:scale-[0.99]"
        >
          <img
            src="icons/check-dark.svg"
            alt=""
            width="18"
            height="18"
            class="h-[18px] w-[18px] shrink-0 block"
          />
          <span>{{ isEditMode() ? 'Salvar alterações' : 'Salvar veículo' }}</span>
        </button>

        @if (showCancel()) {
          <button
            type="button"
            (click)="onCancel()"
            class="w-full cursor-pointer py-[4px] text-center text-[13px] font-medium leading-[1.4] text-[#9aa4b2] transition-colors hover:text-[#f4f6f8]"
          >
            Cancelar
          </button>
        }
      </div>
    </form>
  `,
})
export class VehicleFormComponent {
  readonly vehicle = input<Vehicle | null>(null);
  readonly compact = input<boolean>(false);
  readonly showCancel = input<boolean>(true);

  readonly saveVehicle = output<VehiclePayload>();
  readonly cancelForm = output<void>();

  readonly fuelOptions = FUEL_OPTIONS;

  readonly nome = signal('');
  readonly tipoCombustivel = signal<FuelType>('FLEX');
  readonly mediaGasolina = signal('');
  readonly mediaEtanol = signal('');
  readonly mediaUnica = signal('');
  readonly errorMessage = signal<string | null>(null);

  readonly isEditMode = computed(() => this.vehicle() !== null);
  readonly activeFuelLabel = computed(() => FUEL_LABELS[this.tipoCombustivel()]);

  constructor() {
    effect(() => {
      const current = this.vehicle();
      if (current) {
        this.nome.set(current.nome);
        this.tipoCombustivel.set(current.tipoCombustivel);
        this.mediaGasolina.set(
          current.mediaGasolina !== undefined ? String(current.mediaGasolina).replace('.', ',') : '',
        );
        this.mediaEtanol.set(
          current.mediaEtanol !== undefined ? String(current.mediaEtanol).replace('.', ',') : '',
        );
        this.mediaUnica.set(
          current.mediaUnica !== undefined ? String(current.mediaUnica).replace('.', ',') : '',
        );
        this.errorMessage.set(null);
      } else {
        this.resetFields();
      }
    });
  }

  selectFuelType(fuel: FuelType): void {
    this.tipoCombustivel.set(fuel);
    this.clearError();
  }

  clearError(): void {
    if (this.errorMessage()) {
      this.errorMessage.set(null);
    }
  }

  getInputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    const trimmedName = this.nome().trim();

    if (!trimmedName) {
      this.errorMessage.set('Informe o nome do veículo.');
      return;
    }

    const fuel = this.tipoCombustivel();

    if (fuel === 'FLEX') {
      const gas = parseLocaleNumber(this.mediaGasolina());
      const eth = parseLocaleNumber(this.mediaEtanol());

      if (!Number.isFinite(gas) || gas <= 0) {
        this.errorMessage.set('Informe uma média válida na Gasolina (maior que 0 km/L).');
        return;
      }

      if (!Number.isFinite(eth) || eth <= 0) {
        this.errorMessage.set('Informe uma média válida no Etanol (maior que 0 km/L).');
        return;
      }

      this.saveVehicle.emit({
        nome: trimmedName,
        tipoCombustivel: 'FLEX',
        mediaGasolina: gas,
        mediaEtanol: eth,
      });

      if (!this.isEditMode()) {
        this.resetFields();
      }
      return;
    }

    const unica = parseLocaleNumber(this.mediaUnica());
    if (!Number.isFinite(unica) || unica <= 0) {
      this.errorMessage.set(`Informe uma média válida para ${FUEL_LABELS[fuel]} (maior que 0 km/L).`);
      return;
    }

    this.saveVehicle.emit({
      nome: trimmedName,
      tipoCombustivel: fuel,
      mediaUnica: unica,
    });

    if (!this.isEditMode()) {
      this.resetFields();
    }
  }

  onCancel(): void {
    this.resetFields();
    this.cancelForm.emit();
  }

  resetFields(): void {
    this.nome.set('');
    this.tipoCombustivel.set('FLEX');
    this.mediaGasolina.set('');
    this.mediaEtanol.set('');
    this.mediaUnica.set('');
    this.errorMessage.set(null);
  }
}
