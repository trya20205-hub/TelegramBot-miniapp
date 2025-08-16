import { useCallback, useRef } from 'react';

interface WheelSegment {
  color: string;
  text: string;
  reward: number;
  probability: number;
}

const wheelSegments: WheelSegment[] = [
  { color: '#FFD700', text: '1500', reward: 1500, probability: 0.05 },      // Gold - Jackpot (5%)
  { color: '#FF6B35', text: '1000', reward: 1000, probability: 0.15 },      // Orange - High (15%)
  { color: '#1A73E8', text: '500', reward: 500, probability: 0.20 },        // Blue - Medium (20%)
  { color: '#42A5F5', text: '200', reward: 200, probability: 0.25 },        // Light Blue - Low-Medium (25%)
  { color: '#90CAF9', text: '100', reward: 100, probability: 0.30 },        // Very Light Blue - Low (30%)
  { color: '#E91E63', text: 'BONUS', reward: 0, probability: 0.05 }         // Pink - Bonus Spin (5%)
];

export function useWheel(canvasRef: React.RefObject<HTMLCanvasElement>) {
  const currentRotation = useRef(0);
  const isSpinning = useRef(false);

  const drawWheel = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 15;

    // Clear canvas with gradient background
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw outer glow effect
    const gradient = ctx.createRadialGradient(centerX, centerY, radius - 20, centerX, centerY, radius + 10);
    gradient.addColorStop(0, 'rgba(26, 115, 232, 0.1)');
    gradient.addColorStop(1, 'rgba(26, 115, 232, 0.3)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw segments
    const segmentAngle = (2 * Math.PI) / wheelSegments.length;
    
    wheelSegments.forEach((segment, index) => {
      const startAngle = index * segmentAngle + currentRotation.current;
      const endAngle = startAngle + segmentAngle;

      // Draw segment with gradient
      const segmentGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
      segmentGradient.addColorStop(0, segment.color);
      segmentGradient.addColorStop(1, shadeColor(segment.color, -20));

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = segmentGradient;
      ctx.fill();
      
      // Enhanced stroke
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Add inner highlight
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius - 5, startAngle, endAngle);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw reward amount (larger text)
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + segmentAngle / 2);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 16px Inter';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.lineWidth = 3;
      ctx.strokeText(segment.text, radius * 0.65, -5);
      ctx.fillText(segment.text, radius * 0.65, -5);
      
      // Draw "RC" label for coin rewards
      if (segment.reward > 0) {
        ctx.font = 'bold 10px Inter';
        ctx.strokeText('RC', radius * 0.65, 10);
        ctx.fillText('RC', radius * 0.65, 10);
      }
      
      ctx.restore();
    });

    // Draw center circle with enhanced design
    const centerGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 25);
    centerGradient.addColorStop(0, '#1A73E8');
    centerGradient.addColorStop(1, '#1557B0');
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, 25, 0, 2 * Math.PI);
    ctx.fillStyle = centerGradient;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Draw center highlight
    ctx.beginPath();
    ctx.arc(centerX - 5, centerY - 5, 8, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fill();

    // Draw center dot
    ctx.beginPath();
    ctx.arc(centerX, centerY, 6, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }, [canvasRef]);

  // Helper function to shade colors
  const shadeColor = (color: string, percent: number) => {
    const f = parseInt(color.slice(1), 16);
    const t = percent < 0 ? 0 : 255;
    const p = percent < 0 ? percent * -1 : percent;
    const R = f >> 16;
    const G = f >> 8 & 0x00FF;
    const B = f & 0x0000FF;
    return "#" + (0x1000000 + (Math.round((t - R) * p / 100) + R) * 0x10000 + 
      (Math.round((t - G) * p / 100) + G) * 0x100 + 
      (Math.round((t - B) * p / 100) + B)).toString(16).slice(1);
  };

  const spinWheel = useCallback((onComplete: () => void) => {
    if (isSpinning.current) return;
    
    isSpinning.current = true;
    
    // Calculate spin parameters
    const minSpins = 3;
    const maxSpins = 6;
    const spins = Math.random() * (maxSpins - minSpins) + minSpins;
    const finalRotation = spins * 2 * Math.PI;
    
    const startTime = Date.now();
    const duration = 3000; // 3 seconds
    const startRotation = currentRotation.current;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function for realistic deceleration
      const easeOut = 1 - Math.pow(1 - progress, 3);
      
      currentRotation.current = startRotation + finalRotation * easeOut;
      drawWheel();
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        isSpinning.current = false;
        onComplete();
      }
    };

    animate();
  }, [drawWheel]);

  return { drawWheel, spinWheel };
}
