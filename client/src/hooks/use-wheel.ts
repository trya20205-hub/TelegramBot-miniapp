import { useCallback, useRef } from 'react';

interface WheelSegment {
  color: string;
  text: string;
  reward: number;
  probability: number;
}

const wheelSegments: WheelSegment[] = [
  { color: '#FF6B00', text: '1000', reward: 1000, probability: 0.02 },      // Premium Orange - Jackpot (2%)
  { color: '#E74C3C', text: '800', reward: 800, probability: 0.05 },        // Ruby Red - High (5%)
  { color: '#9B59B6', text: '500', reward: 500, probability: 0.10 },        // Royal Purple - Medium-High (10%)
  { color: '#3498DB', text: '300', reward: 300, probability: 0.28 },        // Ocean Blue - Medium (28%)
  { color: '#1ABC9C', text: '100', reward: 100, probability: 0.35 },        // Emerald Green - Low-Medium (35%)
  { color: '#95A5A6', text: '0 RC', reward: 0, probability: 0.20 }          // Steel Gray - No reward (20%)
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

    // Enable high-quality rendering
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 15;

    // Clear canvas with premium gradient background
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw premium outer glow with multiple layers
    const outerGlow1 = ctx.createRadialGradient(centerX, centerY, radius - 40, centerX, centerY, radius + 30);
    outerGlow1.addColorStop(0, 'rgba(255, 107, 0, 0.3)');
    outerGlow1.addColorStop(0.4, 'rgba(231, 76, 60, 0.2)');
    outerGlow1.addColorStop(0.7, 'rgba(155, 89, 182, 0.15)');
    outerGlow1.addColorStop(1, 'rgba(52, 152, 219, 0.1)');
    ctx.fillStyle = outerGlow1;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Add secondary glow layer for depth
    const outerGlow2 = ctx.createRadialGradient(centerX, centerY, radius - 20, centerX, centerY, radius + 15);
    outerGlow2.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    outerGlow2.addColorStop(0.5, 'rgba(255, 107, 0, 0.15)');
    outerGlow2.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
    ctx.fillStyle = outerGlow2;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw premium segments with advanced shading
    const segmentAngle = (2 * Math.PI) / wheelSegments.length;
    
    wheelSegments.forEach((segment, index) => {
      const startAngle = index * segmentAngle + currentRotation.current;
      const endAngle = startAngle + segmentAngle;

      // Create premium multi-layered gradient
      const segmentGradient = ctx.createRadialGradient(centerX - 30, centerY - 30, 0, centerX, centerY, radius);
      segmentGradient.addColorStop(0, lightenColor(segment.color, 45));
      segmentGradient.addColorStop(0.3, lightenColor(segment.color, 25));
      segmentGradient.addColorStop(0.6, segment.color);
      segmentGradient.addColorStop(0.85, darkenColor(segment.color, 15));
      segmentGradient.addColorStop(1, darkenColor(segment.color, 35));

      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = segmentGradient;
      ctx.fill();
      
      // Premium border with gradient effect
      const borderGradient = ctx.createLinearGradient(centerX, centerY - radius, centerX, centerY + radius);
      borderGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
      borderGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.4)');
      borderGradient.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
      
      ctx.strokeStyle = borderGradient;
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
      ctx.stroke();
      ctx.shadowColor = 'transparent';

      // Inner highlight ring
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius - 6, startAngle, endAngle);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Ultra-fine inner highlight
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius - 12, startAngle, endAngle);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Subtle inner shadow for depth
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius - 18, startAngle, endAngle);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw premium text with advanced effects
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + segmentAngle / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // Create premium text glow with multiple layers
      ctx.font = 'bold 22px "Arial Black", Arial, sans-serif';
      
      // Outer glow layer
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 6;
      ctx.strokeText(segment.text, radius * 0.72, -6);
      
      // Inner glow layer
      ctx.shadowColor = 'rgba(255, 255, 255, 0.9)';
      ctx.shadowBlur = 6;
      ctx.strokeStyle = '#333333';
      ctx.lineWidth = 3;
      ctx.strokeText(segment.text, radius * 0.72, -6);
      
      // Main text with gradient fill
      const textGradient = ctx.createLinearGradient(0, -15, 0, 15);
      textGradient.addColorStop(0, '#ffffff');
      textGradient.addColorStop(0.5, '#f8f9fa');
      textGradient.addColorStop(1, '#e9ecef');
      
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = textGradient;
      ctx.fillText(segment.text, radius * 0.72, -6);
      
      // Premium "RC" label with special effects
      ctx.font = 'bold 16px "Arial Black", Arial, sans-serif';
      
      // RC text shadow and glow
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = 8;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeText('RC', radius * 0.72, 12);
      
      // RC gradient based on reward value
      const rcGradient = ctx.createLinearGradient(0, 8, 0, 16);
      if (segment.reward >= 800) {
        rcGradient.addColorStop(0, '#FFD700'); // Gold
        rcGradient.addColorStop(1, '#FFA500');
      } else if (segment.reward >= 300) {
        rcGradient.addColorStop(0, '#FF6B00'); // Orange  
        rcGradient.addColorStop(1, '#FF4500');
      } else if (segment.reward > 0) {
        rcGradient.addColorStop(0, '#1ABC9C'); // Emerald
        rcGradient.addColorStop(1, '#16A085');
      } else {
        rcGradient.addColorStop(0, '#ffffff'); // White
        rcGradient.addColorStop(1, '#bdc3c7');
      }
      
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = rcGradient;
      ctx.fillText('RC', radius * 0.72, 12);
      
      ctx.restore();
    });

    // Draw ultra-premium center hub with multiple layers
    const centerGradient = ctx.createRadialGradient(centerX - 8, centerY - 8, 0, centerX, centerY, 35);
    centerGradient.addColorStop(0, '#ffffff');
    centerGradient.addColorStop(0.2, '#FFD700');
    centerGradient.addColorStop(0.4, '#FF6B00');
    centerGradient.addColorStop(0.6, '#E74C3C');
    centerGradient.addColorStop(0.8, '#9B59B6');
    centerGradient.addColorStop(1, '#2C3E50');
    
    // Outer shadow ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, 38, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fill();
    
    // Main center hub
    ctx.beginPath();
    ctx.arc(centerX, centerY, 33, 0, 2 * Math.PI);
    ctx.fillStyle = centerGradient;
    ctx.fill();
    
    // Premium outer border
    const borderGradient = ctx.createLinearGradient(centerX - 35, centerY - 35, centerX + 35, centerY + 35);
    borderGradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    borderGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.6)');
    borderGradient.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
    
    ctx.strokeStyle = borderGradient;
    ctx.lineWidth = 4;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.stroke();
    ctx.shadowColor = 'transparent';

    // Inner highlight rings
    ctx.beginPath();
    ctx.arc(centerX, centerY, 26, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(centerX, centerY, 20, 0, 2 * Math.PI);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Premium center crystal with multiple highlights
    const crystalGradient = ctx.createRadialGradient(centerX - 4, centerY - 4, 0, centerX, centerY, 15);
    crystalGradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    crystalGradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.8)');
    crystalGradient.addColorStop(0.7, 'rgba(255, 215, 0, 0.6)');
    crystalGradient.addColorStop(1, 'rgba(255, 107, 0, 0.4)');
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, 12, 0, 2 * Math.PI);
    ctx.fillStyle = crystalGradient;
    ctx.fill();

    // Ultra-bright center highlight
    ctx.beginPath();
    ctx.arc(centerX - 3, centerY - 3, 6, 0, 2 * Math.PI);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fill();
    
    // Center spark
    ctx.beginPath();
    ctx.arc(centerX, centerY, 4, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 6;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Final center point
    ctx.beginPath();
    ctx.arc(centerX, centerY, 2, 0, 2 * Math.PI);
    ctx.fillStyle = '#FFD700';
    ctx.fill();
  }, [canvasRef]);

  const spinWheel = useCallback((onComplete: () => void) => {
    if (isSpinning.current) return;
    
    isSpinning.current = true;
    
    // Enhanced spin parameters for more realistic physics
    const minSpins = 4;
    const maxSpins = 8;
    const spins = Math.random() * (maxSpins - minSpins) + minSpins;
    const finalRotation = spins * 2 * Math.PI + (Math.random() * 2 * Math.PI);
    
    const startTime = Date.now();
    const duration = 4000; // 4 seconds for smoother animation
    const startRotation = currentRotation.current;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Advanced easing function with multiple phases
      let easeProgress;
      if (progress < 0.5) {
        // Initial acceleration phase
        easeProgress = 2 * progress * progress;
      } else {
        // Deceleration phase with realistic physics
        const decelerationProgress = (progress - 0.5) * 2;
        easeProgress = 0.5 + 0.5 * (1 - Math.pow(1 - decelerationProgress, 4));
      }
      
      // Add subtle wobble effect for realism
      const wobble = Math.sin(progress * Math.PI * 20) * (1 - progress) * 0.02;
      
      currentRotation.current = startRotation + (finalRotation * easeProgress) + wobble;
      drawWheel();
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        // Ensure final position is clean
        currentRotation.current = startRotation + finalRotation;
        drawWheel();
        isSpinning.current = false;
        onComplete();
      }
    };

    animate();
  }, [drawWheel]);

  return { drawWheel, spinWheel };
}
