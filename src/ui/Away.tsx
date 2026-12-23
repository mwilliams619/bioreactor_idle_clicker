import { formatDuration, formatNumber } from '../core/format';
import { OFFLINE_CAP_SECONDS } from '../data/balance';
import { Modal } from './Modal';
import { away } from './store';

export function Away() {
  const earned = away.value;
  if (!earned) return null;
  const close = () => (away.value = null);
  return (
    <Modal title="While you were away" testId="away" onClose={close}>
      <p>
        Your lab ran for {formatDuration(earned.seconds)}
        {earned.seconds >= OFFLINE_CAP_SECONDS && ', the longest it can run without you'}.
      </p>
      <p class="earned">
        <b class="money">+${formatNumber(earned.money)}</b>
        <b class="rp">+{formatNumber(earned.rp)} RP</b>
      </p>
      <button class="primary" onClick={close}>
        Back to the lab
      </button>
    </Modal>
  );
}
