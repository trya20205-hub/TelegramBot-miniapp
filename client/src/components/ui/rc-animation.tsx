import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface RCAnimationProps {
  amount: number;
  trigger: boolean;
  onComplete?: () => void;
  className?: string;
  source?: string;
}

export function RCAnimation({ amount, trigger, onComplete, className = "", source = "" }: RCAnimationProps) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (trigger && amount > 0) {
      setShow(true);
      const timer = setTimeout(() => {
        setShow(false);
        onComplete?.();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [trigger, amount, onComplete]);

  if (!show || amount <= 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        className={`fixed inset-0 flex items-center justify-center pointer-events-none z-50 ${className}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        data-testid="rc-animation"
      >
        {/* Confetti Effect */}
        <div className="absolute inset-0">
          {Array.from({ length: 20 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-gold rounded-full"
              initial={{
                x: "50vw",
                y: "50vh",
                scale: 0,
              }}
              animate={{
                x: `${Math.random() * 100}vw`,
                y: `${Math.random() * 100}vh`,
                scale: [0, 1, 0],
                rotate: 360,
              }}
              transition={{
                duration: 1.5,
                delay: i * 0.1,
                ease: "easeOut",
              }}
            />
          ))}
        </div>

        {/* Main Animation */}
        <motion.div
          className="bg-gradient-to-r from-gold to-yellow-300 rounded-2xl p-6 shadow-2xl border-2 border-yellow-300"
          initial={{ scale: 0, rotate: -10 }}
          animate={{ 
            scale: [0, 1.2, 1],
            rotate: [0, 5, 0],
          }}
          transition={{ 
            duration: 0.6,
            ease: "easeOut",
            times: [0, 0.6, 1]
          }}
        >
          <div className="text-center">
            <motion.div
              className="text-black font-bold text-3xl mb-2"
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              +{amount.toLocaleString()} RC
            </motion.div>
            
            {source && (
              <motion.div
                className="text-black text-sm opacity-80"
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.5 }}
              >
                {source}
              </motion.div>
            )}

            <motion.div
              className="flex justify-center mt-2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.7, type: "spring" }}
            >
              <div className="text-2xl">🎉</div>
            </motion.div>
          </div>
        </motion.div>

        {/* Pulse rings */}
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="absolute border-2 border-gold rounded-full"
            initial={{ width: 0, height: 0, opacity: 0.8 }}
            animate={{ 
              width: 300 + i * 100, 
              height: 300 + i * 100, 
              opacity: 0 
            }}
            transition={{ 
              duration: 1.5,
              delay: i * 0.2,
              ease: "easeOut"
            }}
          />
        ))}
      </motion.div>
    </AnimatePresence>
  );
}