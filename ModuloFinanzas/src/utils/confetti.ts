import confetti from 'canvas-confetti';

export const triggerGoalConfetti = () => {
  confetti({
    particleCount: 75,
    spread: 65,
    origin: { y: 0.65 },
    colors: ['#58cc02', '#10b981', '#22d3ee', '#ffc800', '#a855f7']
  });

  setTimeout(() => {
    confetti({
      particleCount: 40,
      angle: 60,
      spread: 55,
      origin: { x: 0.2, y: 0.7 },
      colors: ['#58cc02', '#ffc800', '#22d3ee']
    });
    confetti({
      particleCount: 40,
      angle: 120,
      spread: 55,
      origin: { x: 0.8, y: 0.7 },
      colors: ['#10b981', '#a855f7', '#fbbf24']
    });
  }, 160);
};

export const triggerSmallPop = () => {
  confetti({
    particleCount: 22,
    spread: 45,
    startVelocity: 22,
    ticks: 45,
    origin: { y: 0.6 },
    colors: ['#10b981', '#22d3ee', '#fbbf24']
  });
};
