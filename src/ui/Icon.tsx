const FILES = import.meta.glob<string>('../assets/icons/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** 32×32 pixel art, drawn at a whole-number scale so the pixels stay square. */
export function Icon({ name, scale = 1, locked = false }: { name: string; scale?: 1 | 2; locked?: boolean }) {
  return (
    <img
      class={locked ? 'icon icon-locked' : 'icon'}
      src={FILES[`../assets/icons/${name}.png`]}
      width={32 * scale}
      height={32 * scale}
      alt=""
      draggable={false}
    />
  );
}
