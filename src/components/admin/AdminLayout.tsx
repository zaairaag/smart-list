
import React from 'react';
import { Outlet } from 'react-router-dom';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AdminSidebar } from './AdminSidebar';
import { useSidebar } from '@/components/ui/sidebar';

function AdminLayoutContent() {
  const { open } = useSidebar();
  
  return (
    <div className="min-h-screen flex w-full bg-gradient-to-br from-background via-background to-muted/20">
      <AdminSidebar />
      <main 
        className={`flex-1 transition-all duration-300 ease-in-out ${
          open ? '' : 'ml-[64px]'
        }`}
      >
        {/* Header SaaS moderno */}
        <header className="bg-background/95 backdrop-blur-lg border-b border-border/50 sticky top-0 z-40 shadow-sm">
          <div className="px-6 py-4">
            <div className="flex items-center justify-between max-w-none">
              <div className="flex items-center gap-4">
                <SidebarTrigger className="lg:hidden" />
                <div className="flex items-center gap-6">
                  <h1 className="text-xl font-semibold text-foreground tracking-tight">Painel Administrativo</h1>
                  <div className="hidden xl:flex items-center gap-3">
                    <div className="w-px h-5 bg-border/60"></div>
                    <span className="text-sm text-muted-foreground font-medium">PromoJUINA</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-md border border-border/30">
                  {new Date().toLocaleDateString('pt-BR', { 
                    weekday: 'short', 
                    day: 'numeric', 
                    month: 'short' 
                  })}
                </div>
              </div>
            </div>
          </div>
        </header>
        
        {/* Container SaaS responsivo */}
        <div className="h-[calc(100vh-73px)] overflow-y-auto scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border/30">
          <div className="p-6 space-y-6">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}

export function AdminLayout() {
  return (
    <SidebarProvider defaultOpen={true}>
      <AdminLayoutContent />
    </SidebarProvider>
  );
}
