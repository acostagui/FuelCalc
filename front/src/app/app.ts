import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { ToastContainerComponent } from './components/toast-container/toast-container.component';

type NavSection = 'calculadora' | 'veiculos' | 'historico';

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

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, ToastContainerComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly router = inject(Router);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url || '/calculadora'),
    ),
    { initialValue: '/calculadora' },
  );

  readonly activeSection = computed<NavSection>(() => {
    const url = this.currentUrl();
    if (url.startsWith('/veiculos')) return 'veiculos';
    if (url.startsWith('/historico')) return 'historico';
    return 'calculadora';
  });

  readonly breadcrumbLabel = computed(() => {
    const section = this.activeSection();
    if (section === 'veiculos') return 'Veículos';
    if (section === 'historico') return 'Histórico';
    return 'Calculadora';
  });

  readonly currentPeriodLabel = (() => {
    const now = new Date();
    return `${MONTH_NAMES[now.getMonth()]}, ${now.getFullYear()}`;
  })();
}
