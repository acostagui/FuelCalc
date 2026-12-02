import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { VehicleFormComponent } from '../../components/vehicle-form/vehicle-form.component';
import { VehiclePayload } from '../../models/fuel.models';
import { FuelStorageService } from '../../services/fuel-storage.service';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-vehicle-form-page',
  standalone: true,
  imports: [RouterLink, VehicleFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto flex w-full max-w-[540px] flex-col gap-[24px] pb-[24px]">
      <a
        routerLink="/veiculos"
        class="inline-flex w-fit items-center gap-[6px] text-[12px] font-normal leading-[1.4] text-[#9aa4b2] transition-colors hover:text-[#f4f6f8]"
      >
        <img
          src="icons/back.svg"
          alt=""
          width="16"
          height="16"
          class="h-[16px] w-[16px] shrink-0 block"
        />
        <span>Meus veículos</span>
      </a>

      <app-vehicle-form
        [vehicle]="editingVehicle()"
        [compact]="false"
        [showCancel]="true"
        (saveVehicle)="handleSave($event)"
        (cancelForm)="handleCancel()"
      />
    </div>
  `,
})
export class VehicleFormPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly storage = inject(FuelStorageService);
  private readonly toast = inject(ToastService);

  private readonly vehicleId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id'))),
    { initialValue: null },
  );

  readonly editingVehicle = computed(() => {
    const id = this.vehicleId();
    return id ? (this.storage.getVehicleById(id) ?? null) : null;
  });

  handleSave(payload: VehiclePayload): void {
    const current = this.editingVehicle();
    if (current) {
      this.storage.updateVehicle(current.id, payload);
      this.toast.show(`Veículo "${payload.nome}" atualizado com sucesso.`);
    } else {
      this.storage.addVehicle(payload);
      this.toast.show(`Veículo "${payload.nome}" cadastrado e selecionado!`);
    }
    this.router.navigate(['/veiculos']);
  }

  handleCancel(): void {
    this.router.navigate(['/veiculos']);
  }
}
