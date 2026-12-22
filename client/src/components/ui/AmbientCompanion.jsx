import { useEffect, useRef, useState } from 'react';

const PERCH_STATES = new Set([
  'focus',
  'success',
  'warning',
  'freeze',
  'alert',
  'recall',
]);
const TARGET_SELECTOR = '[data-perch]';
const INTERACTIVE_SELECTOR =
  'button[data-perch], a[data-perch], [role="tab"][data-perch], [role="button"][data-perch], [role="img"][data-perch]';

function isVisibleTarget(element) {
  if (!element?.isConnected || element.closest('[aria-hidden="true"]')) {
    return false;
  }

  const perch = element.getAttribute('data-perch');
  if (!PERCH_STATES.has(perch)) {
    return false;
  }

  const rect = element.getBoundingClientRect();
  if (
    rect.width <= 0 ||
    rect.height <= 0 ||
    rect.right <= 0 ||
    rect.bottom <= 0 ||
    rect.left >= window.innerWidth ||
    rect.top >= window.innerHeight
  ) {
    return false;
  }

  const styles = window.getComputedStyle(element);
  return styles.display !== 'none' && styles.visibility !== 'hidden';
}

function getVisibleTargets(root = document) {
  return Array.from(root.querySelectorAll(TARGET_SELECTOR)).filter(isVisibleTarget);
}

function getPerchPoint(element) {
  const rect = element.getBoundingClientRect();
  const width = window.innerWidth < 640 ? 20 : 26;
  const padding = width / 2 + 4;
  const useRightEdge =
    rect.right + padding <= window.innerWidth || rect.left < padding;
  const x = useRightEdge ? rect.right + 4 : rect.left - 4;
  const y = rect.top + 4;

  return {
    x: Math.max(padding, Math.min(window.innerWidth - padding, x)),
    y: Math.max(padding, Math.min(window.innerHeight - padding, y)),
  };
}

function getRestingAngle() {
  return Math.random() * 24 - 12;
}

export function AmbientCompanion({ enabled, routeKey }) {
  const butterflyRef = useRef(null);
  const targetRef = useRef(null);
  const positionRef = useRef(null);
  const restingAngleRef = useRef(0);
  const [perch, setPerch] = useState('focus');
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setReducedMotion(event.matches);

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (!enabled || reducedMotion) {
      return undefined;
    }

    let flightFrame = 0;
    let reanchorFrame = 0;
    let hoverTimer = 0;
    let idleTimer = 0;
    let routeTimer = 0;

    function setVisible(visible) {
      if (butterflyRef.current) {
        butterflyRef.current.dataset.visible = String(visible);
      }
    }

    function setFlightMode(flying) {
      const butterfly = butterflyRef.current;
      if (!butterfly) return;

      butterfly.dataset.flight = flying ? 'flying' : 'perched';
      const wingDuration = flying
        ? `${140 + Math.random() * 80}ms`
        : `${2.4 + Math.random() * 0.8}s`;
      butterfly.style.setProperty('--wing-duration', wingDuration);
    }

    function placeAt(point, angle) {
      positionRef.current = point;
      if (butterflyRef.current) {
        butterflyRef.current.style.transform =
          `translate3d(${point.x}px, ${point.y}px, 0) translate(-50%, -50%) rotate(${angle}deg)`;
      }
    }

    function moveToTarget(target, instant = false) {
      if (!isVisibleTarget(target)) return;

      const nextPerch = target.getAttribute('data-perch');
      const destination = getPerchPoint(target);
      const current = positionRef.current;
      targetRef.current = target;
      setPerch(nextPerch);
      setVisible(true);

      if (flightFrame) {
        cancelAnimationFrame(flightFrame);
        flightFrame = 0;
      }

      if (!current || instant) {
        restingAngleRef.current = getRestingAngle();
        placeAt(destination, restingAngleRef.current);
        setFlightMode(false);
        return;
      }

      const dx = destination.x - current.x;
      const dy = destination.y - current.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 2) {
        if (butterflyRef.current?.dataset.flight !== 'flying') {
          placeAt(destination, restingAngleRef.current);
        }
        setFlightMode(false);
        return;
      }

      const normalX = -dy / distance;
      const normalY = dx / distance;
      const bend = (Math.random() < 0.5 ? -1 : 1) * Math.min(84, Math.max(24, distance * 0.18));
      const control = {
        x: (current.x + destination.x) / 2 + normalX * bend,
        y: (current.y + destination.y) / 2 + normalY * bend,
      };
      const duration = Math.min(1100, Math.max(460, distance * 0.78));
      const startTime = performance.now();
      const start = { ...current };
      setFlightMode(true);

      function animate(now) {
        const progress = Math.min(1, (now - startTime) / duration);
        const inverse = 1 - progress;
        const point = {
          x:
            inverse * inverse * start.x +
            2 * inverse * progress * control.x +
            progress * progress * destination.x,
          y:
            inverse * inverse * start.y +
            2 * inverse * progress * control.y +
            progress * progress * destination.y,
        };
        const tangentX =
          2 * inverse * (control.x - start.x) +
          2 * progress * (destination.x - control.x);
        const tangentY =
          2 * inverse * (control.y - start.y) +
          2 * progress * (destination.y - control.y);
        const heading = (Math.atan2(tangentY, tangentX) * 180) / Math.PI + 90;

        placeAt(point, heading);
        if (progress < 1) {
          flightFrame = requestAnimationFrame(animate);
          return;
        }

        flightFrame = 0;
        restingAngleRef.current = getRestingAngle();
        placeAt(destination, restingAngleRef.current);
        setFlightMode(false);
      }

      flightFrame = requestAnimationFrame(animate);
    }

    function scheduleIdleHop() {
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(
        () => {
          const candidates = getVisibleTargets().filter(
            (element) => element !== targetRef.current
          );
          if (candidates.length > 0) {
            moveToTarget(candidates[Math.floor(Math.random() * candidates.length)]);
          }
          scheduleIdleHop();
        },
        4500 + Math.random() * 2500
      );
    }

    function queueTarget(target) {
      if (!target || !isVisibleTarget(target)) return;

      window.clearTimeout(hoverTimer);
      scheduleIdleHop();
      hoverTimer = window.setTimeout(() => moveToTarget(target), 110);
    }

    function findInteractiveTarget(event) {
      if (!(event.target instanceof Element)) return null;
      const target = event.target.closest(INTERACTIVE_SELECTOR);
      if (!target || target.matches(':disabled') || !isVisibleTarget(target)) {
        return null;
      }
      return target;
    }

    function handlePointerOver(event) {
      const target = findInteractiveTarget(event);
      if (target && target !== targetRef.current) {
        queueTarget(target);
      }
    }

    function handleClick(event) {
      const target = findInteractiveTarget(event);
      if (target) queueTarget(target);
    }

    function handleInteraction() {
      scheduleIdleHop();
    }

    function handleViewportChange() {
      if (reanchorFrame) return;
      reanchorFrame = requestAnimationFrame(() => {
        reanchorFrame = 0;
        let target = targetRef.current;
        if (!isVisibleTarget(target)) {
          target = getVisibleTargets()[0] || null;
          if (!target) {
            setVisible(false);
            targetRef.current = null;
            return;
          }
          moveToTarget(target);
          return;
        }

        const nextPoint = getPerchPoint(target);
        const current = positionRef.current;
        if (!current) {
          moveToTarget(target, true);
          return;
        }

        if (Math.hypot(nextPoint.x - current.x, nextPoint.y - current.y) < 2) {
          return;
        }

        if (butterflyRef.current?.dataset.flight === 'flying') {
          moveToTarget(target);
        } else {
          placeAt(nextPoint, restingAngleRef.current);
        }
      });
    }

    function getFirstPageTarget() {
      const main = document.querySelector('main');
      const pageTargets = main ? getVisibleTargets(main) : [];
      return pageTargets[0] || getVisibleTargets()[0] || null;
    }

    document.addEventListener('pointerover', handlePointerOver);
    document.addEventListener('click', handleClick);
    document.addEventListener('pointerdown', handleInteraction);
    document.addEventListener('keydown', handleInteraction);
    document.addEventListener('scroll', handleViewportChange, true);
    window.addEventListener('resize', handleViewportChange);
    scheduleIdleHop();
    routeTimer = window.setTimeout(() => {
      const target = getFirstPageTarget();
      if (target) {
        moveToTarget(target, !positionRef.current);
      }
    }, 240);

    return () => {
      window.clearTimeout(hoverTimer);
      window.clearTimeout(idleTimer);
      window.clearTimeout(routeTimer);
      cancelAnimationFrame(flightFrame);
      cancelAnimationFrame(reanchorFrame);
      document.removeEventListener('pointerover', handlePointerOver);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('pointerdown', handleInteraction);
      document.removeEventListener('keydown', handleInteraction);
      document.removeEventListener('scroll', handleViewportChange, true);
      window.removeEventListener('resize', handleViewportChange);
    };
  }, [enabled, reducedMotion, routeKey]);

  if (!enabled || reducedMotion) {
    return null;
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-40" aria-hidden="true">
      <div
        ref={butterflyRef}
        className="ambient-butterfly"
        data-visible="false"
        data-flight="perched"
        style={{
          '--companion-color': `var(--color-${perch})`,
          '--companion-glow': `var(--color-${perch}-glow)`,
        }}
      >
        <svg
          className="ambient-butterfly-svg"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g className="ambient-wing ambient-wing-left">
            <path
              d="M13.2 13.2C10.7 8.2 3.6 2.9 2.1 5.2C0.7 7.6 4.4 13.6 12.5 14.3L13.2 13.2Z"
              fill="var(--companion-color)"
              fillOpacity="0.22"
              stroke="var(--companion-color)"
              strokeWidth="0.8"
            />
            <path
              d="M12.5 14.8C8.7 14.4 4.7 15.2 5.5 18.9C6.2 21.7 10.2 20.8 13.2 15.7L12.5 14.8Z"
              fill="var(--companion-color)"
              fillOpacity="0.16"
              stroke="var(--companion-color)"
              strokeWidth="0.75"
            />
            <path
              d="M12.7 13.8L4.1 6.3M12.5 15.1L6.2 18.2"
              stroke="var(--companion-color)"
              strokeOpacity="0.72"
              strokeWidth="0.45"
              strokeLinecap="round"
            />
          </g>
          <g className="ambient-wing ambient-wing-right">
            <path
              d="M14.8 13.2C17.3 8.2 24.4 2.9 25.9 5.2C27.3 7.6 23.6 13.6 15.5 14.3L14.8 13.2Z"
              fill="var(--companion-color)"
              fillOpacity="0.22"
              stroke="var(--companion-color)"
              strokeWidth="0.8"
            />
            <path
              d="M15.5 14.8C19.3 14.4 23.3 15.2 22.5 18.9C21.8 21.7 17.8 20.8 14.8 15.7L15.5 14.8Z"
              fill="var(--companion-color)"
              fillOpacity="0.16"
              stroke="var(--companion-color)"
              strokeWidth="0.75"
            />
            <path
              d="M15.3 13.8L23.9 6.3M15.5 15.1L21.8 18.2"
              stroke="var(--companion-color)"
              strokeOpacity="0.72"
              strokeWidth="0.45"
              strokeLinecap="round"
            />
          </g>
          <path
            d="M14 12.4V19.2M14 13.4C12.8 10.1 11.6 9.5 10.3 9.1M14 13.4C15.2 10.1 16.4 9.5 17.7 9.1"
            stroke="var(--companion-color)"
            strokeWidth="0.75"
            strokeLinecap="round"
          />
          <ellipse
            cx="14"
            cy="15.7"
            rx="0.85"
            ry="3.1"
            fill="var(--companion-color)"
          />
        </svg>
        <span className="ambient-trail-dot ambient-trail-dot-one" />
        <span className="ambient-trail-dot ambient-trail-dot-two" />
        <span className="ambient-trail-dot ambient-trail-dot-three" />
      </div>
    </div>
  );
}
