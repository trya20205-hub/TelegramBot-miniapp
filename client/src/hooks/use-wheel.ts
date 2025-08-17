import { useCallback, useRef } from 'react';

interface WheelSegment {
  color: string;
  text: string;
  reward: number;
  probability: number;
}

const wheelSegments: WheelSegment[] = [
  { color: '#FFD700', text: '1500', reward: 1500, probability: 0.03 },      // Gold - Jackpot (3%)
  { color: '#2E86DE', text: '1000', reward: 1000, probability: 0.05 },      // Blue - High (5%)
  { color: '#26D0CE', text: '800', reward: 800, probability: 0.10 },        // Light Blue - Medium-High (10%)
  { color: '#A55EEA', text: '500', reward: 500, probability: 0.17 },        // Purple - Medium-Low (17%)
  { color: '#FF69B4', text: '300', reward: 300, probability: 0.18 },        // Pink - Medium-Low (18%)
  { color: '#FF4757', text: '0', reward: 0, probability: 0.08 },            // Red - Zero (8%)
  { color: '#4169E1', text: '300', reward: 300, probability: 0.17 },        // Royal Blue - Medium-Low (17%)
  { color: '#8A2BE2', text: '500', reward: 500, probability: 0.10 },        // Blue Violet - Medium (10%)
  { color: '#00CED1', text: '800', reward: 800, probability: 0.07 },        // Dark Turquoise - High (7%)
  { color: '#DC143C', text: '0', reward: 0, probability: 0.05 }             // Crimson - Zero (5%)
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

    // Draw premium outer ring (blue border like in the reference)
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 15, 0, 2 * Math.PI);
    const outerRing = ctx.createLinearGradient(0, 0, 0, canvas.height);
    outerRing.addColorStop(0, '#1E3A8A');
    outerRing.addColorStop(1, '#3B82F6');
    ctx.fillStyle = outerRing;
    ctx.fill();

    // Inner golden ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 8, 0, 2 * Math.PI);
    ctx.fillStyle = '#FFD700';
    ctx.fill();

    // Draw segments
    const segmentAngle = (2 * Math.PI) / wheelSegments.length;
    
    wheelSegments.forEach((segment, index) => {
      const startAngle = index * segmentAngle + currentRotation.current;
      const endAngle = startAngle + segmentAngle;

      // Create alternating pattern: colored segments and white segments
      const isColoredSegment = index % 2 === 0;
      
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      
      if (isColoredSegment) {
        // Colored segments with gradient
        const segmentGradient = ctx.createRadialGradient(centerX, centerY, 30, centerX, centerY, radius);
        segmentGradient.addColorStop(0, lightenColor(segment.color, 20));
        segmentGradient.addColorStop(1, segment.color);
        ctx.fillStyle = segmentGradient;
      } else {
        // White segments with subtle gradient
        const whiteGradient = ctx.createRadialGradient(centerX, centerY, 30, centerX, centerY, radius);
        whiteGradient.addColorStop(0, '#FFFFFF');
        whiteGradient.addColorStop(1, '#F8F9FA');
        ctx.fillStyle = whiteGradient;
      }
      ctx.fill();
      
      // Clean white borders between segments
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Draw text matching the reference design
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + segmentAngle / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const textColor = isColoredSegment ? '#ffffff' : segment.color;
      
      // Draw reward number
      ctx.font = 'bold 24px "Arial Black", Arial, sans-serif';
      ctx.fillStyle = textColor;
      ctx.strokeStyle = isColoredSegment ? 'rgba(0, 0, 0, 0.3)' : 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 2;
      
      if (segment.reward === 0) {
        ctx.strokeText('ZERO', radius * 0.65, 0);
        ctx.fillText('ZERO', radius * 0.65, 0);
      } else {
        ctx.strokeText(segment.text, radius * 0.65, -5);
        ctx.fillText(segment.text, radius * 0.65, -5);
        
        // Draw "RC" label
        ctx.font = 'bold 16px "Arial Black", Arial, sans-serif';
        ctx.strokeText('RC', radius * 0.65, 12);
        ctx.fillText('RC', radius * 0.65, 12);
      }
      
      ctx.restore();
    });

    // Draw center hub matching reference design - simple blue circle
    ctx.beginPath();
    ctx.arc(centerX, centerY, 20, 0, 2 * Math.PI);
    ctx.fillStyle = '#3B82F6';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.stroke();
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
