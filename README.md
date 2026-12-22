# `@anubhavguptabhaya/tilt-3d`

Zero-dependency, accessible 3D tilt and parallax card effect with full TypeScript support.

Extracted and generalized from [3D-Card-Animation-using-CSS-and-JavaScript](https://github.com/Anubhavguptabhaya/3D-Card-Animation-using-CSS-and-JavaScript):
- Uses `getBoundingClientRect()` instead of viewport center (works anywhere on scrolled pages).
- Uses Pointer Events (`pointerenter`, `pointermove`, `pointerleave`, `pointercancel`) and `requestAnimationFrame`.
- Supports generic `data-tilt-depth` (and `data-tilt-rotate`) pop-out layers.
- Respects `prefers-reduced-motion: reduce` by default.
- Restores original inline styles cleanly on `.destroy()`.

## Install

```bash
npm install @anubhavguptabhaya/tilt-3d
```

## Quick Start

### JavaScript / TypeScript API

```ts
import { createTilt } from '@anubhavguptabhaya/tilt-3d';

const tilt = createTilt('.card', {
  maxTilt: 15,
  perspective: 1000,
  scale: 1.03,
  glare: true,
});

// Clean up when unmounting
tilt.destroy();
```

### Zero-Config Data Attributes

```html
<div class="card" data-tilt data-tilt-max="18" data-tilt-glare="true">
  <h2 data-tilt-depth="60">Pop-out Title</h2>
  <img data-tilt-depth="90" data-tilt-rotate="-12" src="avatar.png" alt="Avatar" />
</div>

<script type="module">
  import { initTiltAll } from '@anubhavguptabhaya/tilt-3d';
  initTiltAll();
</script>
```

## Options

| Option | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `maxTilt` | `number` | `15` | Maximum tilt rotation in degrees |
| `perspective` | `number` | `1000` | CSS perspective distance in pixels |
| `scale` | `number` | `1.02` | Scale factor while tilted |
| `speed` | `number` | `400` | Enter/leave transition duration in ms |
| `easing` | `string` | `'cubic-bezier(.03,.98,.52,.99)'` | CSS transition easing |
| `reverse` | `boolean` | `false` | Invert tilt direction |
| `reset` | `boolean` | `true` | Reset flat when the pointer leaves |
| `axis` | `'both' \| 'x' \| 'y'` | `'both'` | Limit tilt to one axis or both |
| `depthAttribute` | `string` | `'data-tilt-depth'` | Attribute for `translateZ(px)` layers |
| `rotateAttribute` | `string` | `'data-tilt-rotate'` | Attribute for `rotateZ(deg)` layers |
| `respectReducedMotion` | `boolean` | `true` | Disable tilt for `prefers-reduced-motion: reduce` |
| `glare` | `boolean` | `false` | Show a subtle light glare overlay |
| `maxGlare` | `number` | `0.35` | Maximum glare opacity (`0` to `1`) |
| `onChange` | `(state: TiltState) => void` | `undefined` | Called with angles and normalized pointer coords |

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
```

Open `examples/index.html` through a local server after building to preview the demo card.

## License

[MIT](./LICENSE) © Anubhav Guptabhaya
