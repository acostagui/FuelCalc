import { Injectable, signal } from '@angular/core';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  text: string;
  variant: ToastVariant;
}

@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private nextId = 1;
  private readonly messagesSignal = signal<ToastMessage[]>([]);

  readonly messages = this.messagesSignal.asReadonly();

  show(text: string, variant: ToastVariant = 'success', durationMs = 3200): void {
    const id = this.nextId++;
    this.messagesSignal.update((list) => [...list, { id, text, variant }]);

    setTimeout(() => {
      this.dismiss(id);
    }, durationMs);
  }

  dismiss(id: number): void {
    this.messagesSignal.update((list) => list.filter((item) => item.id !== id));
  }
}
