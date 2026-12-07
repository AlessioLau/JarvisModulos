import confetti from 'canvas-confetti';

export const triggerBrainPop = () => {
  confetti({
    particleCount: 28,
    spread: 50,
    startVelocity: 22,
    ticks: 45,
    origin: { y: 0.65 },
    colors: ['#a855f7', '#22d3ee', '#10b981', '#fbbf24']
  });
};

export const triggerOrderCompleteConfetti = () => {
  confetti({
    particleCount: 65,
    spread: 65,
    origin: { y: 0.65 },
    colors: ['#f97316', '#a855f7', '#22d3ee', '#58cc02', '#ffc800']
  });
};
