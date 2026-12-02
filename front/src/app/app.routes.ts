import { Routes } from '@angular/router';
import { CalculatorComponent } from './pages/calculator/calculator.component';
import { HistoryComponent } from './pages/history/history.component';
import { VehicleFormPageComponent } from './pages/vehicle-form-page/vehicle-form-page.component';
import { VehiclesComponent } from './pages/vehicles/vehicles.component';

export const routes: Routes = [
  { path: '', redirectTo: 'calculadora', pathMatch: 'full' },
  { path: 'calculadora', component: CalculatorComponent, title: 'FuelCalc · Calculadora' },
  { path: 'veiculos', component: VehiclesComponent, title: 'FuelCalc · Veículos' },
  { path: 'veiculos/novo', component: VehicleFormPageComponent, title: 'FuelCalc · Novo Veículo' },
  {
    path: 'veiculos/editar/:id',
    component: VehicleFormPageComponent,
    title: 'FuelCalc · Editar Veículo',
  },
  { path: 'historico', component: HistoryComponent, title: 'FuelCalc · Histórico' },
  { path: '**', redirectTo: 'calculadora' },
];
