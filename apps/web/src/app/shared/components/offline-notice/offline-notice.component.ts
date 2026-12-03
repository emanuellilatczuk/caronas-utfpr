import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { NetworkStatusService } from '../../../core/services/network-status.service';

@Component({
  selector: 'app-offline-notice',
  template: `
    @if (isOffline()) {
      <p
        data-testid="offline-notice"
        role="status"
        class="mt-2 text-center font-caption text-xs font-medium text-perigo"
      >
        {{ message() }}
      </p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OfflineNoticeComponent {
  private readonly networkStatus = inject(NetworkStatusService);

  readonly message = input<string>('Ação indisponível sem conexão com a internet.');
  protected readonly isOffline = this.networkStatus.isOffline;
}
