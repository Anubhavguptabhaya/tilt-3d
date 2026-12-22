import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clamp, computeTilt, createTilt, initTiltAll } from './index';

function mockRect(element: HTMLElement, rect: Partial<DOMRect> = {}): void {
  const fullRect: DOMRect = {
    x: 0,
    y: 0,
    left: 100,
    top: 200,
    width: 200,
    height: 100,
    right: 300,
    bottom: 300,
    toJSON: () => ({}),
    ...rect,
  };
  vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(fullRect);
}

function dispatchPointer(
  element: HTMLElement,
  type: 'pointerenter' | 'pointermove' | 'pointerleave' | 'pointercancel',
  coords: { clientX?: number; clientY?: number } = {},
): void {
  element.dispatchEvent(
    new MouseEvent(type, {
      clientX: coords.clientX ?? 0,
      clientY: coords.clientY ?? 0,
      bubbles: true,
    }),
  );
}

describe('clamp', () => {
  it('keeps values within bounds', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });
});

describe('computeTilt', () => {
  const rect = { left: 100, top: 200, width: 200, height: 100 };

  it('returns flat rotation at the center of the element', () => {
    expect(computeTilt(200, 250, rect, { maxTilt: 20 })).toEqual({
      rotateX: 0,
      rotateY: 0,
      percentageX: 0.5,
      percentageY: 0.5,
    });
  });

  it('computes expected angles at corners', () => {
    expect(computeTilt(100, 200, rect, { maxTilt: 20 })).toEqual({
      rotateX: 20,
      rotateY: -20,
      percentageX: 0,
      percentageY: 0,
    });

    expect(computeTilt(300, 300, rect, { maxTilt: 20 })).toEqual({
      rotateX: -20,
      rotateY: 20,
      percentageX: 1,
      percentageY: 1,
    });
  });

  it('clamps pointers outside the element bounds', () => {
    expect(computeTilt(999, -500, rect, { maxTilt: 15 })).toEqual({
      rotateX: 15,
      rotateY: 15,
      percentageX: 1,
      percentageY: 0,
    });
  });

  it('supports reverse direction and single-axis tilt', () => {
    expect(computeTilt(300, 200, rect, { maxTilt: 10, reverse: true })).toEqual({
      rotateX: -10,
      rotateY: -10,
      percentageX: 1,
      percentageY: 0,
    });

    expect(computeTilt(300, 200, rect, { maxTilt: 10, axis: 'x' }).rotateY).toBe(0);
    expect(computeTilt(300, 200, rect, { maxTilt: 10, axis: 'y' }).rotateX).toBe(0);
  });

  it('handles zero-sized rectangles safely', () => {
    expect(computeTilt(10, 10, { left: 0, top: 0, width: 0, height: 0 })).toEqual({
      rotateX: 0,
      rotateY: 0,
      percentageX: 0.5,
      percentageY: 0.5,
    });
  });
});

describe('createTilt', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('throws a clear error when a selector does not match an element', () => {
    expect(() => createTilt('.does-not-exist')).toThrow('[tilt-3d]');
  });

  it('applies 3D transform and fires onChange on pointermove', () => {
    const card = document.createElement('div');
    document.body.appendChild(card);
    mockRect(card);

    const onChange = vi.fn();
    const tilt = createTilt(card, { maxTilt: 20, perspective: 800, scale: 1.05, onChange });

    dispatchPointer(card, 'pointermove', { clientX: 300, clientY: 200 });

    expect(card.style.transform).toBe(
      'perspective(800px) rotateX(20deg) rotateY(20deg) scale3d(1.05, 1.05, 1.05)',
    );
    expect(onChange).toHaveBeenCalledWith({
      rotateX: 20,
      rotateY: 20,
      percentageX: 1,
      percentageY: 0,
    });

    dispatchPointer(card, 'pointerleave');
    expect(card.style.transform).toBe(
      'perspective(800px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
    );

    tilt.destroy();
  });

  it('animates depth and rotate parallax layers on enter and resets on leave', () => {
    document.body.innerHTML = `
      <div class="card">
        <h2 data-tilt-depth="80">Title</h2>
        <img data-tilt-depth="120" data-tilt-rotate="-15" />
      </div>
    `;
    const card = document.querySelector<HTMLElement>('.card')!;
    const title = card.querySelector<HTMLElement>('h2')!;
    const img = card.querySelector<HTMLElement>('img')!;

    const tilt = createTilt(card);

    dispatchPointer(card, 'pointerenter');
    expect(title.style.transform).toBe('translateZ(80px)');
    expect(img.style.transform).toBe('translateZ(120px) rotateZ(-15deg)');

    dispatchPointer(card, 'pointerleave');
    expect(title.style.transform).toBe('translateZ(0px)');
    expect(img.style.transform).toBe('translateZ(0px) rotateZ(0deg)');

    tilt.destroy();
    expect(title.style.transform).toBe('');
    expect(img.style.transform).toBe('');
  });

  it('creates and cleans up glare overlay when glare is enabled', () => {
    const card = document.createElement('div');
    document.body.appendChild(card);
    mockRect(card);

    const tilt = createTilt(card, { glare: true, maxGlare: 0.5 });
    expect(card.querySelector('[data-tilt-glare-overlay]')).not.toBeNull();

    dispatchPointer(card, 'pointermove', { clientX: 300, clientY: 250 });
    const inner = card.querySelector<HTMLElement>('[data-tilt-glare-overlay] > div')!;
    expect(inner.style.opacity).toBe('0.5');

    tilt.update({ glare: false });
    expect(card.querySelector('[data-tilt-glare-overlay]')).toBeNull();

    tilt.destroy();
  });

  it('respects prefers-reduced-motion when enabled', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    }));

    const card = document.createElement('div');
    document.body.appendChild(card);
    mockRect(card);

    const tilt = createTilt(card, { respectReducedMotion: true });
    dispatchPointer(card, 'pointermove', { clientX: 300, clientY: 200 });
    expect(card.style.transform).toBe('');

    tilt.update({ respectReducedMotion: false });
    dispatchPointer(card, 'pointermove', { clientX: 300, clientY: 200 });
    expect(card.style.transform).toContain('rotateX(15deg)');

    tilt.destroy();
  });

  it('keeps transform on leave when reset is false and restores styles on destroy', () => {
    const card = document.createElement('div');
    card.style.transform = 'translateX(4px)';
    document.body.appendChild(card);
    mockRect(card);

    const tilt = createTilt(card, { reset: false, maxTilt: 10 });
    dispatchPointer(card, 'pointermove', { clientX: 300, clientY: 250 });
    const tiltedTransform = card.style.transform;

    dispatchPointer(card, 'pointerleave');
    expect(card.style.transform).toBe(tiltedTransform);

    tilt.destroy();
    expect(card.style.transform).toBe('translateX(4px)');
    expect(card.style.willChange).toBe('');
  });
});

describe('initTiltAll', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 1;
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('initializes all [data-tilt] elements and reads data attributes', () => {
    document.body.innerHTML = `
      <div class="a" data-tilt data-tilt-max="25" data-tilt-glare="true"></div>
      <div class="b" data-tilt data-tilt-axis="y"></div>
    `;
    const a = document.querySelector<HTMLElement>('.a')!;
    const b = document.querySelector<HTMLElement>('.b')!;
    mockRect(a);
    mockRect(b);

    const instances = initTiltAll();
    expect(instances).toHaveLength(2);
    expect(a.querySelector('[data-tilt-glare-overlay]')).not.toBeNull();

    dispatchPointer(a, 'pointermove', { clientX: 300, clientY: 200 });
    expect(a.style.transform).toContain('rotateX(25deg) rotateY(25deg)');

    dispatchPointer(b, 'pointermove', { clientX: 300, clientY: 200 });
    expect(b.style.transform).toContain('rotateX(0deg) rotateY(15deg)');

    instances.forEach((instance) => instance.destroy());
  });
});
