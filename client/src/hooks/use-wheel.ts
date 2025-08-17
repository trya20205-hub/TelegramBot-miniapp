import { useCallback, useRef } from 'react';

interface WheelSegment {
  color: string;
  text: string;
  reward: number;
  probability: number;
}

const wheelSegments: WheelSegment[] = [
  { color: '#FFD700', text: '1500', reward: 1500, probability: 0.03 },      // Brilliant Gold - Jackpot (3%)
  { color: '#FF4757', text: '1000', reward: 1000, probability: 0.05 },      // Vibrant Red - High (5%)
  { color: '#FF6B35', text: '800', reward: 800, probability: 0.10 },        // Orange Flame - Medium-High (10%)
  { color: '#2E86DE', text: '500', reward: 500, probability: 0.27 },        // Electric Blue - Medium (27%)
  { color: '#26D0CE', text: '300', reward: 300, probability: 0.35 },        // Turquoise - Low-Medium (35%)
  { color: '#A55EEA', text: '0', reward: 0, probability: 0.20 }             // Purple - No reward (20%)
];

// Helper functions for color manipulation
function lightenColor(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) + amt;
  const B = (num >> 8 & 0x00FF) + amt;
  const G = (num & 0x0000FF) + amt;
  return "#" + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 + (B < 255 ? B < 1 ? 0 : B : 255) * 0x100 + (G < 255 ? G < 1 ? 0 : G : 255)).toString(16).slice(1);
}

function darkenColor(color: string, percent: number): string {
  const num = parseInt(color.replace("#", ""), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) - amt;
  const B = (num >> 8 & 0x00FF) - amt;
  const G = (num & 0x0000FF) - amt;
  return "#" + (0x1000000 + (R > 255 ? 255 : R < 0 ? 0 : R) * 0x10000 + (B > 255 ? 255 : B < 0 ? 0 : B) * 0x100 + (G > 255 ? 255 : G < 0 ? 0 : G)).toString(16).slice(1);
}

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

    // Clear canvas with enhanced gradient background
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw animated outer glow effect
    const outerGlow = ctx.createRadialGradient(centerX, centerY, radius - 30, centerX, centerY, radius + 20);
    outerGlow.addColorStop(0, 'rgba(255, 215, 0, 0.15)');
    outerGlow.addColorStop(0.5, 'rgba(46, 134, 222, 0.2)');
    outerGlow.addColorStop(1, 'rgba(165, 94, 234, 0.25)');
    ctx.fillStyle = outerGlow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw segments
    const segmentAngle = (2 * Math.PI) / wheelSegments.length;
    
    wheelSegments.forEach((segment, index) => {
      const startAngle = index * segmentAngle + currentRotation.current;
      const endAngle = startAngle + segmentAngle;

      // Draw segment with enhanced 3D gradient
      const segmentGradient = ctx.createRadialGradient(centerX, centerY, 20, centerX, centerY, radius);
      segmentGradient.addColorStop(0, lightenColor(segment.color, 30));
      segmentGradient.addColorStop(0.7, segment.color);
      segmentGradient.addColorStop(1, darkenColor(segment.color, 20));

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = segmentGradient;
      ctx.fill();
      
      // Enhanced 3D border effect
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;
      ctx.stroke();
      ctx.shadowColor = 'transparent';

      // Add multiple highlight layers for 3D effect
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius - 8, startAngle, endAngle);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius - 15, startAngle, endAngle);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw enhanced reward text with glow effect
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + segmentAngle / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Create text glow effect
      ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 5;
      ctx.font = 'bold 20px "Arial Black", Arial, sans-serif';
      
      // Draw reward number with enhanced styling
      ctx.strokeText(segment.text, radius * 0.7, -8);
      ctx.fillText(segment.text, radius * 0.7, -8);
      
      // Draw "RC" label with golden color for rewards
      ctx.font = 'bold 14px "Arial Black", Arial, sans-serif';
      ctx.fillStyle = segment.reward > 0 ? '#FFD700' : '#ffffff';
      ctx.strokeText('RC', radius * 0.7, 10);
      ctx.fillText('RC', radius * 0.7, 10);
      
      ctx.shadowColor = 'transparent';
      
      ctx.restore();
    });

    // Draw enhanced center hub with 3D effect
    const centerGradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 30);
    centerGradient.addColorStop(0, '#FFD700');
    centerGradient.addColorStop(0.3, '#FF6B35');
    centerGradient.addColorStop(0.7, '#2E86DE');
    centerGradient.addColorStop(1, '#1A73E8');
    
    // Outer ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, 30, 0, 2 * Math.PI);
    ctx.fillStyle = centerGradient;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    // Inner ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, 22, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Center highlight with animated shimmer effect
    ctx.beginPath();
    ctx.arc(centerX - 6, centerY - 6, 10, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fill();

    // Center crystal effect
    ctx.beginPath();
    ctx.arc(centerX, centerY, 8, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fill();
    
    // Ultra-bright center dot
    ctx.beginPath();
    ctx.arc(centerX, centerY, 3, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 4;
    ctx.fill();
    ctx.shadowColor = 'transparent';
  }, [canvasRef]);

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
