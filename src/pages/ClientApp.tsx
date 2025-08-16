
import { Outlet } from "react-router-dom";
import { useAuth } from "@/providers/AuthProvider";
import { TrendingDown } from "lucide-react";
import { useState } from "react";
import BottomNavigation from "@/components/BottomNavigation";
import HamburgerMenu from "@/components/HamburgerMenu";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { useIconSize } from "@/hooks/useIconSize";

export default function ClientApp() {
  const { user } = useAuth();
  const { isMobile } = useIconSize();

  // Configurações responsivas para o header
  const getHeaderPadding = () => {
    if (typeof window === 'undefined') return 'px-4 py-3';
    const width = window.innerWidth;
    if (width <= 320) return 'px-2 py-2';
    if (width <= 375) return 'px-3 py-2.5';
    return 'px-4 py-3';
  };

  const getLogoSize = () => {
    if (typeof window === 'undefined') return 'w-8 h-8';
    const width = window.innerWidth;
    if (width <= 320) return 'w-6 h-6';
    if (width <= 375) return 'w-7 h-7';
    return 'w-8 h-8';
  };

  const getTitleSize = () => {
    if (typeof window === 'undefined') return 'text-xl';
    const width = window.innerWidth;
    if (width <= 320) return 'text-base';
    if (width <= 375) return 'text-lg';
    return 'text-xl';
  };

  const logoIconSize = isMobile && typeof window !== 'undefined' && window.innerWidth <= 320 
    ? 'h-3 w-3' 
    : 'h-4 w-4';

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-green-50">
      {/* Header Global Simplificado */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-orange-100 safe-area-padding-top">
        <div className={`flex items-center gap-3 ${getHeaderPadding()}`}>
          <HamburgerMenu />
          
          {/* Logo e título */}
          <div className="flex items-center gap-2">
            <div className={`${getLogoSize()} bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center flex-shrink-0`}>
              <TrendingDown className={`${logoIconSize} text-white`} />
            </div>
            <h1 className={`${getTitleSize()} font-bold bg-gradient-to-r from-orange-600 to-green-600 bg-clip-text text-transparent whitespace-nowrap`}>
              PromoJUINA
            </h1>
          </div>
        </div>
      </header>

      {/* Conteúdo das Páginas */}
      <main className="flex-1 pb-20">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>

      {/* FAB de Navegação */}
      <BottomNavigation />
    </div>
  );
}
