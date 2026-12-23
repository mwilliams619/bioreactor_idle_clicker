import { signal } from '@preact/signals';
import { formatNumber } from '../core/format';
import { canFreeze, freezePreview } from '../core/prestige';
import { PRODUCTS } from '../data/products';
import { Icon } from './Icon';
import { Modal } from './Modal';
import { reducedMotion } from './motion';
import { dispatch, game, saveNow, tab } from './store';

const open = signal(false);
const keep = signal<string | null>(null);

/** Shown at the top of Research once a freeze is possible. */
export function FreezeButton() {
  const s = game.value;
  if (!canFreeze(s)) return null;
  return (
    <button
      class="freeze-button"
      data-testid="freeze"
      onClick={() => {
        keep.value = null;
        open.value = true;
      }}
    >
      <b>Freeze the strain</b>
      <span>+{freezePreview(s).gainPercent}% forever</span>
    </button>
  );
}

export function FreezeDialog() {
  if (!open.value) return null;
  const s = game.value;
  const { gainPercent, totalPercent } = freezePreview(s);
  const owned = PRODUCTS.filter((p) => s.products.includes(p.id)).sort((a, b) => b.baseRate - a.baseRate);
  const chosen = owned.find((p) => p.id === keep.value);
  const close = () => (open.value = false);

  const confirm = () => {
    if (!chosen || !dispatch({ type: 'freeze', keepProduct: chosen.id })) return;
    saveNow();
    close();
    tab.value = 'upgrades';
    frost();
  };

  return (
    <Modal title="Freeze the strain" testId="freeze-dialog" onClose={close}>
      <p>
        Start over with one product and its organism, and earn{' '}
        <b>
          +{gainPercent}% money and RP forever
          {totalPercent > gainPercent && ` (+${totalPercent}% in total)`}
        </b>
        .
      </p>
      <fieldset class="keep-list">
        <legend>Which product do you keep?</legend>
        {owned.map((p) => (
          <label key={p.id} data-testid={`keep-${p.id}`}>
            <input type="radio" name="keep" checked={keep.value === p.id} onChange={() => (keep.value = p.id)} />
            <Icon name={p.icon} />
            <span>{p.name}</span>
            <small>${formatNumber(p.baseRate)}/s base</small>
          </label>
        ))}
      </fieldset>
      <div class="modal-actions">
        <button class="secondary" onClick={close}>
          Cancel
        </button>
        <button class="primary" data-testid="freeze-confirm" disabled={!chosen} onClick={confirm}>
          {chosen ? 'Freeze and restart' : 'Choose a product'}
        </button>
      </div>
    </Modal>
  );
}

/** A pale flash over the screen as the new run starts. */
function frost() {
  if (reducedMotion()) return;
  const el = document.createElement('div');
  el.className = 'frost';
  document.body.append(el);
  el.animate([{ opacity: 0.9 }, { opacity: 0 }], { duration: 1200, easing: 'ease-out' }).onfinish = () => el.remove();
}
