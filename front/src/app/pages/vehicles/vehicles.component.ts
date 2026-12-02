import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { VehicleFormComponent } from '../../components/vehicle-form/vehicle-form.component';
import { FUEL_LABELS, Vehicle, VehiclePayload } from '../../models/fuel.models';
import { FuelStorageService } from '../../services/fuel-storage.service';
import { ToastService } from '../../services/toast.service';
import { getVehicleConsumptionLine } from '../../utils/fuel-calculator';

@Component({
  selector: 'app-vehicles',
  standalone: true,
  imports: [RouterLink, VehicleFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-[22px] lg:gap-[32px]">
      <!-- Título da página -->
      <div class="flex flex-col gap-[6px]">
        <h1 class="text-[28px] font-semibold leading-[1.3] text-[#f4f6f8] lg:text-[32px]">
          <span class="lg:hidden">Sua garagem</span>
          <span class="hidden lg:inline">Seus veículos</span>
        </h1>
        <p class="text-[13px] font-normal leading-[1.4] text-[#9aa4b2] lg:text-[14px]">
          <span class="lg:hidden">Um lugar para cada caminho.</span>
          <span class="hidden lg:inline">Todos os consumos, organizados em um só lugar.</span>
        </p>
      </div>

      <!-- Grid responsivo: Mobile single-column, Desktop 2 colunas fiel ao Web · Veículos -->
      <div class="grid grid-cols-1 items-start gap-[24px] lg:grid-cols-[minmax(0,1.28fr)_minmax(0,1fr)]">
        <!-- Coluna esquerda: Garagem cadastrada -->
        <section class="flex flex-col gap-[16px] lg:gap-[20px]">
          <div class="flex items-center justify-between gap-[10px]">
            <h2
              class="text-[10px] font-semibold uppercase tracking-wide text-[#9aa4b2] lg:text-[18px] lg:normal-case lg:tracking-normal lg:text-[#f4f6f8]"
            >
              <span class="lg:hidden">Meus veículos</span>
              <span class="hidden lg:inline">Minha garagem</span>
            </h2>
            <span
              class="rounded-[6px] bg-[#252a32] px-[8px] py-[4px] text-[10px] font-medium leading-[1.4] text-[#9aa4b2] lg:bg-[#102c25] lg:px-[10px] lg:py-[5px] lg:text-[11px] lg:text-[#73ddb7]"
            >
              {{ storage.vehicles().length }}
              {{ storage.vehicles().length === 1 ? 'cadastrado' : 'cadastrados' }}
            </span>
          </div>

          @if (storage.vehicles().length === 0) {
            <div
              class="flex flex-col items-center gap-[12px] rounded-[16px] border border-dashed border-[#2a3038] bg-[#181b20] px-[20px] py-[36px] text-center"
            >
              <img
                src="icons/car-muted.svg"
                alt=""
                width="28"
                height="28"
                class="h-[28px] w-[28px] opacity-70"
              />
              <p class="text-[14px] font-semibold text-[#f4f6f8]">Nenhum veículo cadastrado</p>
              <p class="max-w-[280px] text-[12px] text-[#9aa4b2]">
                Cadastre seu primeiro veículo com as médias reais de consumo para começar a calcular.
              </p>
            </div>
          } @else {
            <div class="flex flex-col gap-[12px] lg:gap-[14px]">
              @for (vehicle of storage.vehicles(); track vehicle.id) {
                @let isSelected = storage.selectedVehicle()?.id === vehicle.id;
                <article
                  (click)="selectVehicle(vehicle)"
                  class="group relative flex cursor-pointer flex-col gap-[14px] rounded-[16px] border bg-[#181b20] p-[16px] transition-all lg:py-[20px]"
                  [class]="
                    isSelected
                      ? 'border-[#28634f] shadow-[0_0_0_1px_rgba(16,185,129,0.12)]'
                      : 'border-[#2a3038] hover:border-[#3c4552]'
                  "
                >
                  <div class="flex items-center gap-[10px]">
                    <div
                      class="flex shrink-0 items-center justify-center rounded-[11px] p-[10px] transition-colors"
                      [class]="isSelected ? 'bg-[#102c25]' : 'bg-[#232830]'"
                    >
                      <img
                        [src]="isSelected ? 'icons/car-active.svg' : 'icons/car-muted.svg'"
                        alt=""
                        width="22"
                        height="22"
                        class="h-[22px] w-[22px] shrink-0 block"
                      />
                    </div>

                    <div class="flex min-w-0 flex-1 flex-col items-start gap-[4px]">
                      <h3
                        class="w-full truncate text-[13px] font-semibold leading-[1.4] text-[#f4f6f8] lg:text-[16px]"
                      >
                        {{ vehicle.nome }}
                      </h3>
                      <span
                        class="rounded-[6px] px-[8px] py-[4px] text-[10px] font-medium leading-[1.4]"
                        [class]="
                          isSelected
                            ? 'bg-[#102c25] text-[#73ddb7]'
                            : 'bg-[#252a32] text-[#9aa4b2]'
                        "
                      >
                        {{ fuelLabels[vehicle.tipoCombustivel] }}
                      </span>
                    </div>

                    <!-- Ações Editar / Excluir -->
                    <div class="flex shrink-0 items-center gap-[6px]">
                      <button
                        type="button"
                        (click)="onEditClick($event, vehicle)"
                        class="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[8px] border border-transparent text-[#9aa4b2] transition-colors hover:border-[#2a3038] hover:bg-[#232830]"
                        [attr.aria-label]="'Editar ' + vehicle.nome"
                        title="Editar veículo"
                      >
                        <img
                          src="icons/edit.svg"
                          alt=""
                          width="18"
                          height="18"
                          class="h-[18px] w-[18px] shrink-0 block"
                        />
                      </button>

                      @if (pendingDeleteId() === vehicle.id) {
                        <div
                          class="flex items-center gap-[4px] rounded-[8px] border border-[#7f1d1d] bg-[#2a1215] px-[6px] py-[4px]"
                          (click)="$event.stopPropagation()"
                        >
                          <button
                            type="button"
                            (click)="confirmDelete(vehicle)"
                            class="cursor-pointer rounded bg-[#dc2626] px-[8px] py-[3px] text-[11px] font-semibold text-white transition-colors hover:bg-[#ef4444]"
                          >
                            Excluir
                          </button>
                          <button
                            type="button"
                            (click)="pendingDeleteId.set(null)"
                            class="cursor-pointer px-[4px] text-[11px] text-[#fca5a5] hover:text-white"
                          >
                            Não
                          </button>
                        </div>
                      } @else {
                        <button
                          type="button"
                          (click)="requestDelete($event, vehicle.id)"
                          class="flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-[8px] border border-transparent text-[#9aa4b2] transition-colors hover:border-[#7f1d1d]/60 hover:bg-[#2a1215] hover:text-[#f87171]"
                          [attr.aria-label]="'Excluir ' + vehicle.nome"
                          title="Excluir veículo"
                        >
                          <svg
                            width="16"
                            height="16"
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
                      }
                    </div>
                  </div>

                  <div class="flex items-center justify-between gap-[10px]">
                    <p
                      class="flex-1 text-[11px] font-normal leading-[1.4] text-[#9aa4b2] lg:text-[13px]"
                    >
                      {{ formatLine(vehicle) }}
                    </p>
                    @if (isSelected) {
                      <div class="flex shrink-0 items-center gap-[5px]">
                        <span class="hidden text-[11px] font-medium text-[#73ddb7] sm:inline">
                          Em uso
                        </span>
                        <img
                          src="icons/check-accent.svg"
                          alt="Veículo selecionado"
                          width="16"
                          height="16"
                          class="h-[16px] w-[16px] shrink-0 block"
                        />
                      </div>
                    }
                  </div>
                </article>
              }
            </div>
          }

          <!-- Botão Mobile: Novo Veículo -->
          <a
            routerLink="/veiculos/novo"
            class="mt-[4px] flex w-full items-center justify-center gap-[8px] rounded-[12px] bg-[#10b981] py-[14px] text-[14px] font-semibold leading-[1.4] text-[#0f1115] transition-colors hover:bg-[#14c98d] lg:hidden"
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

          <!-- Informação Mobile -->
          <div class="flex items-center gap-[10px] lg:hidden">
            <img
              src="icons/info-muted.svg"
              alt=""
              width="17"
              height="17"
              class="h-[17px] w-[17px] shrink-0 block"
            />
            <p class="flex-1 text-[11px] font-normal leading-[1.4] text-[#9aa4b2]">
              Suas médias ficam salvas para os próximos cálculos.
            </p>
          </div>

          <!-- Dica Desktop (Web · Veículos) -->
          <div class="hidden flex-col gap-[8px] rounded-[14px] bg-[#102c25] p-[20px] lg:flex">
            <p class="text-[15px] font-medium leading-[1.4] text-[#73ddb7]">
              Seu consumo muda com o caminho.
            </p>
            <p class="text-[13px] font-normal leading-[1.4] text-[#9aa4b2]">
              Revise as médias do veículo quando mudar a rotina entre cidade e estrada.
            </p>
          </div>
        </section>

        <!-- Coluna direita Desktop: Formulário integrado (Web · Veículos) -->
        <aside
          class="hidden rounded-[20px] border border-[#2a3038] bg-[#181b20] p-[24px] lg:block"
        >
          <app-vehicle-form
            [vehicle]="desktopEditingVehicle()"
            [compact]="true"
            [showCancel]="desktopEditingVehicle() !== null"
            (saveVehicle)="handleDesktopSave($event)"
            (cancelForm)="desktopEditingVehicle.set(null)"
          />
        </aside>
      </div>
    </div>
  `,
})
export class VehiclesComponent {
  readonly storage = inject(FuelStorageService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly fuelLabels = FUEL_LABELS;
  readonly desktopEditingVehicle = signal<Vehicle | null>(null);
  readonly pendingDeleteId = signal<string | null>(null);

  formatLine(vehicle: Vehicle): string {
    return getVehicleConsumptionLine(vehicle);
  }

  selectVehicle(vehicle: Vehicle): void {
    this.storage.selectVehicle(vehicle.id);
  }

  onEditClick(event: Event, vehicle: Vehicle): void {
    event.stopPropagation();
    this.pendingDeleteId.set(null);

    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      this.desktopEditingVehicle.set(vehicle);
    } else {
      this.router.navigate(['/veiculos/editar', vehicle.id]);
    }
  }

  requestDelete(event: Event, vehicleId: string): void {
    event.stopPropagation();
    this.pendingDeleteId.set(vehicleId);
  }

  confirmDelete(vehicle: Vehicle): void {
    this.storage.deleteVehicle(vehicle.id);
    if (this.desktopEditingVehicle()?.id === vehicle.id) {
      this.desktopEditingVehicle.set(null);
    }
    this.pendingDeleteId.set(null);
    this.toast.show(`Veículo "${vehicle.nome}" removido.`, 'info');
  }

  handleDesktopSave(payload: VehiclePayload): void {
    const editing = this.desktopEditingVehicle();
    if (editing) {
      this.storage.updateVehicle(editing.id, payload);
      this.desktopEditingVehicle.set(null);
      this.toast.show(`Veículo "${payload.nome}" atualizado com sucesso.`);
    } else {
      this.storage.addVehicle(payload);
      this.toast.show(`Veículo "${payload.nome}" cadastrado e selecionado!`);
    }
  }
}
