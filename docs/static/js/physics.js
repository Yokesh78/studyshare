// C:\Users\yokes\MyCreations\studyshare\static\js\physics.js

export class Spring {
  constructor({ stiffness = 200, damping = 20, mass = 1 }) {
    this.stiffness = stiffness;
    this.damping = damping;
    this.mass = mass;
  }

  update(target, dt, currentValue, velocity) {
    const displacement = currentValue - target;
    const springForce = -this.stiffness * displacement;
    const dampingForce = -this.damping * velocity;
    const acceleration = (springForce + dampingForce) / this.mass;
    
    const newVelocity = velocity + acceleration * (dt / 1000);
    const newValue = currentValue + newVelocity * (dt / 1000);
    
    // Settled threshold
    const settled = Math.abs(newValue - target) < 0.001 && Math.abs(newVelocity) < 0.001;

    return { value: settled ? target : newValue, velocity: newVelocity, settled };
  }
}

export function project(initialVelocity, decelerationRate = 0.998) {
  return (initialVelocity / 1000) * decelerationRate / (1 - decelerationRate);
}

export function rubberband(overshoot, dimension, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

export function calculateVelocity(history) {
  if (history.length < 2) return 0;
  const last = history[history.length - 1];
  const first = history[0];
  const dt = last.time - first.time;
  if (dt === 0) return 0;
  return ((last.value - first.value) / dt) * 1000; // units per second
}

export function relativeVelocity(gestureVelocity, currentValue, targetValue) {
  const distance = targetValue - currentValue;
  if (distance === 0) return 0;
  return gestureVelocity / distance;
}

export function animateSpring(element, property, target, config = {}) {
  const spring = new Spring(config);
  let currentValue = parseFloat(getComputedStyle(element)[property]) || 0;
  let velocity = 0;
  let lastTime = performance.now();

  function tick(time) {
    const dt = time - lastTime;
    lastTime = time;

    const state = spring.update(target, dt, currentValue, velocity);
    currentValue = state.value;
    velocity = state.velocity;

    element.style[property] = currentValue;

    if (!state.settled) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

export function springValue(from, to, config, onUpdate) {
  const spring = new Spring(config);
  let current = from;
  let velocity = 0;
  let lastTime = performance.now();

  function tick(time) {
    const dt = time - lastTime;
    lastTime = time;

    const state = spring.update(to, dt, current, velocity);
    current = state.value;
    velocity = state.velocity;

    onUpdate(current);

    if (!state.settled) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}
