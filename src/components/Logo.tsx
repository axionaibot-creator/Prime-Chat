import React from 'react';
import { motion } from 'framer-motion';

interface LogoProps {
  className?: string;
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ className = "", size = 40 }) => {
  return (
    <motion.div 
      className={`relative flex items-center justify-center rounded-2xl bg-black ${className}`}
      style={{ width: size, height: size }}
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.8, ease: "easeOut" }}
    >
      <svg 
        viewBox="0 0 100 100" 
        className="w-[85%] h-[85%] fill-white"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Stylized Circular Chat Icon */}
        <circle 
          cx="50" 
          cy="42" 
          r="38" 
        />
        {/* Chat bubble tail for the circle */}
        <path
          d="M25 70 L 10 90 L 45 80"
        />
      </svg>
    </motion.div>
  );
};

export default Logo;
