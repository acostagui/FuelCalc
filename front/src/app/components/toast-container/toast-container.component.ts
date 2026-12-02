import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="pointer-events-none fixed top-4 left-4 right-4 z-50 flex flex-col items-center gap-2 lg:left-auto lg:right-6 lg:top-6 lg:items-end"
      aria-live="polite"
    >
      @for (toast of toastService.messages(); track toast.id) {
        <div
          class="pointer-events-auto flex w-full max-w-[360px] items-center gap-3 rounded-[12px] border px-4 py-3 text-[13px] font-medium shadow-xl backdrop-blur-md transition-all"
          [class]="
            toast.variant === 'error'
              ? 'border-[#7f1d1d] bg-[#2a1215]/95 text-[#fca5a5]'
              : toast.variant === 'info'
                ? 'border-[#2a3038] bg-[#181b20]/95 text-[#f4f6f8]'
                : 'border-[#255244] bg-[#102c25]/95 text-[#73ddb7]'
          "
          role="status"
        >
          @if (toast.variant === 'success') {
            <img
              src="icons/check-accent.svg"
              alt=""
              width="16"
              height="16"
              class="h-[16px] w-[16px] shrink-0 block"
            />
          } @else {
            <img
              src="icons/info-accent.svg"
              alt=""
              width="16"
              height="16"
              class="h-[16px] w-[16px] shrink-0 block"
            />
          }
          <span class="flex-1 leading-[1.4]">{{ toast.text }}</span>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            class="cursor-pointer rounded p-1 text-[#9aa4b2] transition-colors hover:text-[#f4f6f8]"
            aria-label="Fechar notificação"
          >
            ✕
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);
}
