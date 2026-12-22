import { useEffect, useRef } from 'preact/hooks';
import { CHASSIS } from '../data/chassis';
import { PRODUCTS } from '../data/products';
import { SENSORS_NOTE } from '../data/tutorial';
import { ChassisCard, ProductCard } from './ProductCard';
import { focusCard, game, notebookTab, type NotebookTab } from './store';

export const SENSORS_NOTE_ID = 'sensors-note';

const PAGES: { id: NotebookTab; label: string }[] = [
  { id: 'chassis', label: 'Chassis' },
  { id: 'products', label: 'Products' },
];

export function Notebook() {
  const s = game.value;
  const page = notebookTab.value;
  const list = useRef<HTMLDivElement>(null);

  const show = (id: NotebookTab) => {
    notebookTab.value = id;
    list.current?.scrollTo(0, 0);
  };

  useEffect(() => {
    if (!focusCard.value) return;
    const card = document.getElementById(`card-${focusCard.value}`);
    focusCard.value = null;
    card?.scrollIntoView();
    card?.focus({ preventScroll: true });
  }, [focusCard.value]);

  return (
    <section class="notebook" data-testid="notebook" aria-label="Lab Notebook">
      <div class="pages" role="group" aria-label="Notebook page">
        {PAGES.map(({ id, label }) => (
          <button key={id} data-testid={`page-${id}`} aria-pressed={page === id} onClick={() => show(id)}>
            {label}
          </button>
        ))}
      </div>
      <div class="cards" ref={list}>
        {page === 'chassis' ? (
          <>
            {CHASSIS.map((c) => (
              <ChassisCard key={c.id} chassis={c} state={s} />
            ))}
            <article class="card" id={`card-${SENSORS_NOTE_ID}`} data-testid={`card-${SENSORS_NOTE_ID}`} tabIndex={-1}>
              <h3>{SENSORS_NOTE.title}</h3>
              <p>{SENSORS_NOTE.text}</p>
            </article>
          </>
        ) : (
          CHASSIS.map((c) => (
            <section key={c.id} aria-label={c.name}>
              <h2>{c.name}</h2>
              {PRODUCTS.filter((p) => p.chassis === c.id).map((p) => (
                <ProductCard key={p.id} product={p} state={s} />
              ))}
            </section>
          ))
        )}
      </div>
    </section>
  );
}
