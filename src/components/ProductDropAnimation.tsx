
import React, { useEffect, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { useIconSize } from '@/hooks/useIconSize';

interface ProductDropAnimationProps {
  isAnimating: boolean;
  onAnimationComplete: () => void;
  productName?: string;
  startPosition?: { x: number; y: number };
}

export default function ProductDropAnimation({ 
  isAnimating, 
  onAnimationComplete, 
  productName,
  startPosition 
}: ProductDropAnimationProps) {
  const [showAnimation, setShowAnimation] = useState(false);
  const { getIconSize } = useIconSize();

  useEffect(() => {
    if (isAnimating) {
      setShowAnimation(true);
      const timer = setTimeout(() => {
        setShowAnimation(false);
        onAnimationComplete();
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [isAnimating, onAnimationComplete]);

  if (!showAnimation) return null;

  // Usar posição do botão clicado ou posição padrão
  const startPos = startPosition || {
    x: window.innerWidth / 2,
    y: window.innerHeight / 3
  };

  // Usar exatamente os mesmos tamanhos responsivos do FAB principal
  const fabSize = getIconSize({
    xs: 'w-16 h-16', // iPhone SE - 64px
    sm: 'w-20 h-20', // iPhone padrão - 80px  
    md: 'w-20 h-20', // iPhone Plus - 80px
    lg: 'w-24 h-24'  // Tablets - 96px
  });

  // Ícone do carrinho com os mesmos tamanhos do FAB principal
  const iconSize = getIconSize({
    xs: 'h-5 w-5',   
    sm: 'h-6 w-6',   
    md: 'h-6 w-6',   
    lg: 'h-8 w-8'    
  });

  return (
    <>
      <style>{`
        @keyframes drop-to-cart-natural {
          0% {
            transform: translate(-50%, 0) scale(1);
            opacity: 1;
          }
          50% {
            transform: translate(-50%, -40px) scale(0.8);
            opacity: 0.9;
          }
          80% {
            transform: translate(-50%, -60px) scale(0.3);
            opacity: 0.3;
          }
          100% {
            transform: translate(-50%, -80px) scale(0.1);
            opacity: 0;
          }
        }
        @keyframes cart-absorb-effect {
          0% {
            transform: translateX(-50%) scale(1);
            box-shadow: 
              0 0 0 4px #16a34a,
              0 0 0 8px rgba(34, 197, 94, 0.3),
              0 6px 25px rgba(34, 197, 94, 0.6);
          }
          30% {
            transform: translateX(-50%) scale(1.05);
          }
          50% {
            transform: translateX(-50%) scale(1.15);
            box-shadow: 
              0 0 0 8px #22c55e,
              0 0 0 16px rgba(34, 197, 94, 0.5),
              0 8px 35px rgba(34, 197, 94, 0.8);
          }
          70% {
            transform: translateX(-50%) scale(1.05);
          }
          100% {
            transform: translateX(-50%) scale(1);
            box-shadow: 
              0 0 0 4px #16a34a,
              0 0 0 8px rgba(34, 197, 94, 0.3),
              0 6px 25px rgba(34, 197, 94, 0.6);
          }
        }
        @keyframes cart-icon-grow {
          0% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.3);
          }
          100% {
            transform: scale(1);
          }
        }
        .drop-animation-natural {
          animation: drop-to-cart-natural 1s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
        }
        .cart-absorb {
          animation: cart-absorb-effect 0.6s ease-out forwards;
        }
        .cart-icon-grow {
          animation: cart-icon-grow 0.6s ease-out forwards;
        }
      `}</style>
      
      <div className="fixed inset-0 pointer-events-none z-[60]">
        {/* Produto caindo - modificado para NÃO aparecer sobre o FAB */}
        <div 
          className="absolute drop-animation-natural"
          style={{
            left: '50%',
            bottom: '104px', // Bem acima do FAB para não aparecer sobre ele
            transform: `translate(-50%, 0) translate(${startPos.x - window.innerWidth / 2}px, ${startPos.y - (window.innerHeight - 200)}px)`
          }}
        >
          <div className="bg-white rounded-lg shadow-xl p-3 border-2 border-green-500">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <ShoppingCart className="h-4 w-4 text-green-600" />
              </div>
              <span className="text-sm font-medium text-gray-900 max-w-[120px] truncate">
                {productName || 'Produto'}
              </span>
            </div>
          </div>
        </div>

        {/* Efeito de absorção no FAB - posicionamento EXATO do FAB principal */}
        <div 
          className="fixed cart-absorb"
          style={{
            left: '50%',
            bottom: '24px', // Exatamente igual ao FAB principal
            transform: 'translateX(-50%)', // SEM translateY para alinhamento perfeito
            zIndex: 60
          }}
        >
          <div 
            className={`${fabSize} cart-absorb-container`}
            style={{
              borderRadius: '50% !important',
              border: 'none !important',
              overflow: 'hidden',
              boxSizing: 'border-box',
              background: 'linear-gradient(to bottom right, #10b981, #16a34a, #166534)',
              boxShadow: `
                0 0 0 4px #16a34a,
                0 0 0 8px rgba(34, 197, 94, 0.3),
                0 6px 25px rgba(34, 197, 94, 0.6),
                0 12px 45px rgba(0,0,0,0.25),
                inset 0 3px 6px rgba(255,255,255,0.3),
                inset 0 -3px 6px rgba(0,0,0,0.3)
              `
            }}
          >
            <div className="flex items-center justify-center w-full h-full relative">
              <ShoppingCart 
                className={`${iconSize} text-white cart-icon-grow`} 
                strokeWidth={2.5}
                style={{
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))'
                }}
              />
              
              {/* Efeito de brilho superior */}
              <div 
                className="absolute top-3 left-3 w-6 h-6 rounded-full opacity-40 pointer-events-none"
                style={{
                  background: 'radial-gradient(circle, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.3) 50%, transparent 80%)',
                  filter: 'blur(1px)'
                }}
              />
              
              {/* Reflexo lateral */}
              <div 
                className="absolute top-2 right-3 w-3 h-8 rounded-full opacity-30 pointer-events-none"
                style={{
                  background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.6) 50%, transparent 100%)',
                  transform: 'rotate(15deg)',
                  filter: 'blur(0.5px)'
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
