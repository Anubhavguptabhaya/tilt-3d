export type TiltAxis = 'both' | 'x' | 'y';

export interface TiltState {
  rotateX: number;
  rotateY: number;
  /** Pointer X position within the element, clamped from 0 (left) to 1 (right). */
  percentageX: number;
  /** Pointer Y position within the element, clamped from 0 (top) to 1 (bottom). */
  percentageY: number;
}

export interface TiltOptions {
  /** Maximum tilt rotation in degrees. Defaults to `15`. */
  maxTilt?: number;
  /** CSS perspective distance in pixels. Defaults to `1000`. */
  perspective?: number;
  /** Scale applied while tilted. Defaults to `1.02`. */
  scale?: number;
  /** Transition speed in milliseconds when entering/leaving. Defaults to `400`. */
  speed?: number;
  /** CSS transition timing function. Defaults to `'cubic-bezier(.03,.98,.52,.99)'`. */
  easing?: string;
  /** Invert the tilt direction. Defaults to `false`. */
  reverse?: boolean;
  /** Reset back to flat when the pointer leaves. Defaults to `true`. */
  reset?: boolean;
  /** Restrict tilt to one axis or allow both. Defaults to `'both'`. */
  axis?: TiltAxis;
  /** Attribute used to detect inner parallax pop-out layers (value in px). Defaults to `'data-tilt-depth'`. */
  depthAttribute?: string;
  /** Optional attribute for Z-axis rotation on parallax layers while hovered (value in deg). Defaults to `'data-tilt-rotate'`. */
  rotateAttribute?: string;
  /** Disable animation when the user prefers reduced motion. Defaults to `true`. */
  respectReducedMotion?: boolean;
  /** Render a dynamic light-glare overlay inside the element. Defaults to `false`. */
  glare?: boolean;
  /** Maximum glare opacity between 0 and 1. Defaults to `0.35`. */
  maxGlare?: number;
  /** Callback fired whenever tilt state updates. */
  onChange?: (state: TiltState) => void;
}

export interface TiltInstance {
  /** Remove event listeners, glare overlay, and restore original inline styles. */
  destroy(): void;
  /** Smoothly reset the element and depth layers back to their neutral state. */
  reset(): void;
  /** Merge new options into the running instance. */
  update(nextOptions: Partial<TiltOptions>): void;
}

type RectLike = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;

type ResolvedTiltOptions = Required<Omit<TiltOptions, 'onChange'>> & {
  onChange?: (state: TiltState) => void;
};

const DEFAULT_OPTIONS: ResolvedTiltOptions = {
  maxTilt: 15,
  perspective: 1000,
  scale: 1.02,
  speed: 400,
  easing: 'cubic-bezier(.03,.98,.52,.99)',
  reverse: false,
  reset: true,
  axis: 'both',
  depthAttribute: 'data-tilt-depth',
  rotateAttribute: 'data-tilt-rotate',
  respectReducedMotion: true,
  glare: false,
  maxGlare: 0.35,
  onChange: undefined,
};

const GLARE_ATTR = 'data-tilt-glare-overlay';

/** Restrict a numeric value to the inclusive range `[min, max]`. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function round2(value: number): number {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
}

/**
 * Compute normalized pointer position and CSS rotation angles for a pointer
 * event inside the given element bounding rectangle.
 */
export function computeTilt(
  pointerX: number,
  pointerY: number,
  rect: RectLike,
  options: Pick<TiltOptions, 'maxTilt' | 'reverse' | 'axis'> = {},
): TiltState {
  if (rect.width <= 0 || rect.height <= 0) {
    return { rotateX: 0, rotateY: 0, percentageX: 0.5, percentageY: 0.5 };
  }

  const maxTilt = options.maxTilt ?? DEFAULT_OPTIONS.maxTilt;
  const reverse = options.reverse ?? DEFAULT_OPTIONS.reverse;
  const axis = options.axis ?? DEFAULT_OPTIONS.axis;
  const direction = reverse ? -1 : 1;

  const percentageX = clamp((pointerX - rect.left) / rect.width, 0, 1);
  const percentageY = clamp((pointerY - rect.top) / rect.height, 0, 1);

  const rotateY = axis === 'x' ? 0 : round2((percentageX - 0.5) * 2 * maxTilt * direction);
  const rotateX = axis === 'y' ? 0 : round2(-(percentageY - 0.5) * 2 * maxTilt * direction);

  return {
    rotateX,
    rotateY,
    percentageX: round2(percentageX),
    percentageY: round2(percentageY),
  };
}

function resolveElement(target: HTMLElement | string): HTMLElement {
  if (typeof target !== 'string') {
    return target;
  }

  const element = document.querySelector<HTMLElement>(target);
  if (!element) {
    throw new Error(`[tilt-3d] Element not found for selector "${target}".`);
  }
  return element;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function parseBooleanAttr(value: string | null): boolean | undefined {
  if (value === null) return undefined;
  if (value === '' || value === 'true') return true;
  if (value === 'false') return false;
  return undefined;
}

function parseNumberAttr(value: string | null): number | undefined {
  if (value === null || value.trim() === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function readDataOptions(element: HTMLElement): Partial<TiltOptions> {
  const opts: Partial<TiltOptions> = {};

  const maxTilt = parseNumberAttr(element.getAttribute('data-tilt-max'));
  if (maxTilt !== undefined) opts.maxTilt = maxTilt;

  const perspective = parseNumberAttr(element.getAttribute('data-tilt-perspective'));
  if (perspective !== undefined) opts.perspective = perspective;

  const scale = parseNumberAttr(element.getAttribute('data-tilt-scale'));
  if (scale !== undefined) opts.scale = scale;

  const speed = parseNumberAttr(element.getAttribute('data-tilt-speed'));
  if (speed !== undefined) opts.speed = speed;

  const reverse = parseBooleanAttr(element.getAttribute('data-tilt-reverse'));
  if (reverse !== undefined) opts.reverse = reverse;

  const reset = parseBooleanAttr(element.getAttribute('data-tilt-reset'));
  if (reset !== undefined) opts.reset = reset;

  const glare = parseBooleanAttr(element.getAttribute('data-tilt-glare'));
  if (glare !== undefined) opts.glare = glare;

  const maxGlare = parseNumberAttr(element.getAttribute('data-tilt-max-glare'));
  if (maxGlare !== undefined) opts.maxGlare = maxGlare;

  const axis = element.getAttribute('data-tilt-axis');
  if (axis === 'both' || axis === 'x' || axis === 'y') {
    opts.axis = axis;
  }

  return opts;
}

interface SavedLayerStyle {
  element: HTMLElement;
  transform: string;
  transition: string;
}

/**
 * Attach an interactive 3D tilt and parallax effect to an element.
 */
export function createTilt(target: HTMLElement | string, userOptions: TiltOptions = {}): TiltInstance {
  const element = resolveElement(target);
  let options: ResolvedTiltOptions = {
    ...DEFAULT_OPTIONS,
    ...userOptions,
    maxGlare: clamp(userOptions.maxGlare ?? DEFAULT_OPTIONS.maxGlare, 0, 1),
  };

  const originalStyles = {
    transform: element.style.transform,
    transformStyle: element.style.transformStyle,
    transition: element.style.transition,
    willChange: element.style.willChange,
    position: element.style.position,
    overflow: element.style.overflow,
  };

  let layerStyles: SavedLayerStyle[] = [];
  let glareWrapper: HTMLDivElement | null = null;
  let glareInner: HTMLDivElement | null = null;
  let rafId: number | null = null;
  let transitionTimer: ReturnType<typeof setTimeout> | null = null;
  let isDestroyed = false;

  const isDisabledByMotionPref = (): boolean =>
    options.respectReducedMotion && prefersReducedMotion();

  const collectLayers = (): void => {
    const nodes = element.querySelectorAll<HTMLElement>(`[${options.depthAttribute}]`);
    layerStyles = Array.from(nodes).map((node) => ({
      element: node,
      transform: node.style.transform,
      transition: node.style.transition,
    }));
  };

  const applyLayers = (active: boolean): void => {
    const transition = `transform ${options.speed}ms ${options.easing}`;
    for (const { element: layer } of layerStyles) {
      const depth = parseNumberAttr(layer.getAttribute(options.depthAttribute)) ?? 0;
      const rotate = parseNumberAttr(layer.getAttribute(options.rotateAttribute)) ?? 0;
      layer.style.transition = transition;
      layer.style.transform = active
        ? `translateZ(${depth}px)${rotate !== 0 ? ` rotateZ(${rotate}deg)` : ''}`
        : `translateZ(0px)${rotate !== 0 ? ' rotateZ(0deg)' : ''}`;
    }
  };

  const restoreLayers = (): void => {
    for (const saved of layerStyles) {
      saved.element.style.transform = saved.transform;
      saved.element.style.transition = saved.transition;
    }
    layerStyles = [];
  };

  const removeGlare = (): void => {
    if (glareWrapper && glareWrapper.parentNode === element) {
      element.removeChild(glareWrapper);
    }
    glareWrapper = null;
    glareInner = null;
    element.style.position = originalStyles.position;
    element.style.overflow = originalStyles.overflow;
  };

  const ensureGlare = (): void => {
    if (!options.glare) {
      removeGlare();
      return;
    }
    if (glareWrapper) return;

    const computedPosition =
      typeof window.getComputedStyle === 'function'
        ? window.getComputedStyle(element).position
        : '';
    if (!computedPosition || computedPosition === 'static') {
      element.style.position = 'relative';
    }
    element.style.overflow = 'hidden';

    glareWrapper = document.createElement('div');
    glareWrapper.setAttribute(GLARE_ATTR, '');
    glareWrapper.style.position = 'absolute';
    glareWrapper.style.inset = '0';
    glareWrapper.style.pointerEvents = 'none';
    glareWrapper.style.borderRadius = 'inherit';
    glareWrapper.style.overflow = 'hidden';

    glareInner = document.createElement('div');
    glareInner.style.position = 'absolute';
    glareInner.style.inset = '0';
    glareInner.style.pointerEvents = 'none';
    glareInner.style.opacity = '0';
    glareInner.style.transition = `opacity ${options.speed}ms ${options.easing}`;
    glareInner.style.background =
      'radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0) 65%)';

    glareWrapper.appendChild(glareInner);
    element.appendChild(glareWrapper);
  };

  const setTransition = (): void => {
    if (transitionTimer !== null) {
      clearTimeout(transitionTimer);
    }
    element.style.transition = `transform ${options.speed}ms ${options.easing}`;
    transitionTimer = setTimeout(() => {
      if (!isDestroyed) {
        element.style.transition = '';
      }
      transitionTimer = null;
    }, options.speed);
  };

  const cancelFrame = (): void => {
    if (rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const applyTransform = (state: TiltState): void => {
    element.style.transform =
      `perspective(${options.perspective}px) ` +
      `rotateX(${state.rotateX}deg) ` +
      `rotateY(${state.rotateY}deg) ` +
      `scale3d(${options.scale}, ${options.scale}, ${options.scale})`;

    if (glareInner) {
      const gx = round2(state.percentageX * 100);
      const gy = round2(state.percentageY * 100);
      const intensity =
        Math.max(Math.abs(state.percentageX - 0.5), Math.abs(state.percentageY - 0.5)) * 2;
      glareInner.style.background =
        `radial-gradient(circle at ${gx}% ${gy}%, rgba(255, 255, 255, 0.9), rgba(255, 255, 255, 0) 65%)`;
      glareInner.style.opacity = String(round2(intensity * options.maxGlare));
    }

    options.onChange?.(state);
  };

  const reset = (): void => {
    cancelFrame();
    setTransition();
    const neutralState: TiltState = {
      rotateX: 0,
      rotateY: 0,
      percentageX: 0.5,
      percentageY: 0.5,
    };
    element.style.transform =
      `perspective(${options.perspective}px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)`;
    if (glareInner) {
      glareInner.style.opacity = '0';
    }
    applyLayers(false);
    options.onChange?.(neutralState);
  };

  const handlePointerEnter = (): void => {
    if (isDisabledByMotionPref()) return;
    setTransition();
    applyLayers(true);
  };

  const handlePointerMove = (event: MouseEvent): void => {
    if (isDisabledByMotionPref()) return;
    const { clientX, clientY } = event;
    cancelFrame();

    const run = (): void => {
      rafId = null;
      if (isDestroyed) return;
      const rect = element.getBoundingClientRect();
      const state = computeTilt(clientX, clientY, rect, options);
      applyTransform(state);
    };

    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(run);
    } else {
      run();
    }
  };

  const handlePointerLeave = (): void => {
    if (isDisabledByMotionPref()) return;
    if (options.reset) {
      reset();
    }
  };

  element.style.transformStyle = 'preserve-3d';
  element.style.willChange = 'transform';
  collectLayers();
  ensureGlare();

  element.addEventListener('pointerenter', handlePointerEnter);
  element.addEventListener('pointermove', handlePointerMove);
  element.addEventListener('pointerleave', handlePointerLeave);
  element.addEventListener('pointercancel', handlePointerLeave);

  const update = (nextOptions: Partial<TiltOptions>): void => {
    const prevDepthAttr = options.depthAttribute;
    options = {
      ...options,
      ...nextOptions,
      maxGlare: clamp(nextOptions.maxGlare ?? options.maxGlare, 0, 1),
    };

    if (options.depthAttribute !== prevDepthAttr) {
      restoreLayers();
      collectLayers();
    }
    ensureGlare();
  };

  const destroy = (): void => {
    if (isDestroyed) return;
    isDestroyed = true;
    cancelFrame();
    if (transitionTimer !== null) {
      clearTimeout(transitionTimer);
      transitionTimer = null;
    }

    element.removeEventListener('pointerenter', handlePointerEnter);
    element.removeEventListener('pointermove', handlePointerMove);
    element.removeEventListener('pointerleave', handlePointerLeave);
    element.removeEventListener('pointercancel', handlePointerLeave);

    removeGlare();
    restoreLayers();

    element.style.transform = originalStyles.transform;
    element.style.transformStyle = originalStyles.transformStyle;
    element.style.transition = originalStyles.transition;
    element.style.willChange = originalStyles.willChange;
  };

  return { destroy, reset, update };
}

/**
 * Initialize tilt effects for every element matching the selector (defaults to `'[data-tilt]'`).
 * Individual elements can override options using `data-tilt-max`, `data-tilt-perspective`,
 * `data-tilt-scale`, `data-tilt-speed`, `data-tilt-reverse`, `data-tilt-reset`,
 * `data-tilt-axis`, `data-tilt-glare`, and `data-tilt-max-glare`.
 */
export function initTiltAll(
  selector = '[data-tilt]',
  baseOptions: TiltOptions = {},
): TiltInstance[] {
  const elements = document.querySelectorAll<HTMLElement>(selector);
  return Array.from(elements).map((element) =>
    createTilt(element, { ...baseOptions, ...readDataOptions(element) }),
  );
}
