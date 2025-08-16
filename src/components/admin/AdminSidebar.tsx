
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  ShoppingCart, 
  Store, 
  Package, 
  Tag, 
  Ruler, 
  GitBranch,
  Home,
  Settings,
  LogOut,
  User,
  Clock
} from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/providers/AuthProvider';

const mainMenuItems = [
  { 
    title: 'Dashboard', 
    url: '/admin', 
    icon: Home,
    description: 'Visão geral e analytics do sistema'
  }
];

const managementItems = [
  { 
    title: 'Ofertas', 
    url: '/admin/ofertas', 
    icon: ShoppingCart,
    description: 'Gerenciar ofertas e promoções'
  },
  { 
    title: 'Supermercados', 
    url: '/admin/supermercados', 
    icon: Store,
    description: 'Cadastrar estabelecimentos'
  },
  { 
    title: 'Usuários', 
    url: '/admin/usuarios', 
    icon: User,
    description: 'Gerenciar usuários do sistema'
  },
  { 
    title: 'Produtos Similares', 
    url: '/admin/produtos-similares', 
    icon: GitBranch,
    description: 'Relações de similaridade'
  }
];

const configItems = [
  { 
    title: 'Categorias', 
    url: '/admin/categorias', 
    icon: Tag,
    description: 'Gerenciar categorias'
  },
  { 
    title: 'Unidades', 
    url: '/admin/unidades', 
    icon: Ruler,
    description: 'Unidades de medida'
  },
  { 
    title: 'Planos', 
    url: '/admin/planos', 
    icon: Package,
    description: 'Gerenciar planos de assinatura'
  },
  { 
    title: 'Trial', 
    url: '/admin/trial', 
    icon: Clock,
    description: 'Configurações de período trial'
  }
];

export function AdminSidebar() {
  const { open, setOpen } = useSidebar();
  const { signOut, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const NavItem = ({ item }: { item: typeof mainMenuItems[0] }) => (
    <SidebarMenuItem>
      <SidebarMenuButton asChild tooltip={!open ? item.title : undefined}>
        <NavLink 
          to={item.url} 
          end={item.url === '/admin'}
          className={({ isActive }) => 
            `flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 min-h-[44px] ${
              isActive 
                ? 'bg-primary/10 text-primary border border-primary/20 shadow-sm font-medium' 
                : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground border border-transparent'
            }`
          }
        >
          <item.icon className="h-4 w-4 shrink-0" />
          {open && (
            <div className="flex-1 min-w-0">
              <div className="font-medium text-sm leading-tight">{item.title}</div>
              <div className="text-xs text-muted-foreground/80 leading-tight">
                {item.description}
              </div>
            </div>
          )}
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <Sidebar 
      className={`fixed left-0 top-0 h-screen border-r border-border/50 bg-background/95 backdrop-blur-lg shadow-sm transition-all duration-300 ${
        open ? 'w-[280px]' : 'w-[64px]'
      }`} 
      collapsible="icon"
    >
      <SidebarHeader className="border-b border-border/30 bg-background/50">
        <div className="flex items-center gap-3 p-4">
          <div className="w-8 h-8 bg-gradient-to-tr from-primary to-primary/80 rounded-lg flex items-center justify-center shadow-sm">
            <span className="text-primary-foreground font-bold text-xs">PJ</span>
          </div>
          {open && (
            <div>
              <h2 className="font-semibold text-foreground text-base">PromoJUINA</h2>
              <p className="text-xs text-muted-foreground/80">Admin Panel</p>
            </div>
          )}
          <SidebarTrigger className="ml-auto p-1.5 hover:bg-muted/50 rounded-md transition-colors" />
        </div>
      </SidebarHeader>

      <SidebarContent className="px-3 py-4 bg-background/50 overflow-y-auto h-[calc(100vh-140px)] scrollbar-thin scrollbar-track-transparent scrollbar-thumb-border/30">
        {/* Menu Principal */}
        <SidebarGroup className="mb-6">
          <SidebarGroupLabel className={`${!open ? 'sr-only' : 'text-xs font-medium text-foreground/80 uppercase tracking-wide mb-2 px-3'}`}>
            Principal
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {mainMenuItems.map((item) => (
                <NavItem key={item.title} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Gestão */}
        <SidebarGroup className="mb-6">
          <SidebarGroupLabel className={`${!open ? 'sr-only' : 'text-xs font-medium text-foreground/80 uppercase tracking-wide mb-2 px-3'}`}>
            Gestão
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {managementItems.map((item) => (
                <NavItem key={item.title} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Configurações */}
        <SidebarGroup>
          <SidebarGroupLabel className={`${!open ? 'sr-only' : 'text-xs font-medium text-foreground/80 uppercase tracking-wide mb-2 px-3'}`}>
            Configurações
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {configItems.map((item) => (
                <NavItem key={item.title} item={item} />
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border/30 p-3 bg-background/50">
        {open ? (
          <div className="space-y-3">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-muted/30">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-secondary to-secondary/80 text-secondary-foreground shadow-sm">
                <User className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-foreground leading-tight">
                  {user?.email?.split('@')[0] || 'Admin'}
                </div>
                <div className="text-xs text-muted-foreground/80 leading-tight">
                  Administrador
                </div>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="w-full justify-start gap-2 h-8 rounded-lg text-xs"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </Button>
          </div>
        ) : (
          <div className="space-y-2 flex flex-col items-center">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-secondary to-secondary/80 text-secondary-foreground shadow-sm">
              <User className="h-4 w-4" />
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleLogout}
              className="w-8 h-8 p-0 rounded-lg"
              title="Sair"
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
