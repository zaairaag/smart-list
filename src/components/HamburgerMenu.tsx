
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Menu, Home, User, LogOut, MessageCircle } from 'lucide-react';
import { useAuth } from '@/providers/AuthProvider';
import { useIconSize } from '@/hooks/useIconSize';

const menuItems = [
  { id: 'home', path: '/', label: 'Início', icon: Home },
  { id: 'perfil', path: '/perfil', label: 'Perfil', icon: User }
];

export default function HamburgerMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, signOut } = useAuth();
  const location = useLocation();
  const { getIconSize } = useIconSize();

  const handleLogout = async () => {
    await signOut();
    setIsOpen(false);
  };

  const handleWhatsAppHelp = () => {
    const phoneNumber = '556631913606';
    const message = 'Olá, preciso de ajuda, vim através do App PromoJUINA';
    const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    window.open(whatsappURL, '_blank');
    setIsOpen(false);
  };

  const menuIconSize = getIconSize({
    xs: 'h-4 w-4',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-5 w-5'
  });

  const itemIconSize = getIconSize({
    xs: 'h-5 w-5',
    sm: 'h-5 w-5',
    md: 'h-5 w-5',
    lg: 'h-6 w-6'
  });

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon"
          className="hover:bg-orange-50"
        >
          <Menu className={`${menuIconSize} text-gray-600`} />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-72">
        <SheetHeader className="pb-6">
          <SheetTitle className="text-left">Menu</SheetTitle>
          <div className="text-sm text-muted-foreground text-left">
            {user?.user_metadata?.full_name || user?.email}
          </div>
        </SheetHeader>
        
        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Button
                key={item.id}
                variant="ghost"
                asChild
                className={`
                  w-full justify-start h-12 px-3
                  ${isActive 
                    ? 'bg-primary/10 text-primary border-r-2 border-primary' 
                    : 'text-gray-700 hover:bg-gray-50'
                  }
                `}
                onClick={() => setIsOpen(false)}
              >
                <Link to={item.path} className="flex items-center gap-3">
                  <Icon className={`${itemIconSize}`} />
                  <span className="font-medium">{item.label}</span>
                </Link>
              </Button>
            );
          })}
          
          {/* Botão de Ajuda via WhatsApp */}
          <Button
            variant="ghost"
            onClick={handleWhatsAppHelp}
            className="w-full justify-start h-12 px-3 text-gray-700 hover:bg-green-50 hover:text-green-700 transition-colors"
          >
            <div className="flex items-center gap-3">
              <MessageCircle className={`${itemIconSize} text-green-600`} />
              <div className="flex flex-col items-start">
                <span className="font-medium">Ajuda</span>
                <span className="text-xs text-green-600">via WhatsApp</span>
              </div>
            </div>
          </Button>
          
          <hr className="my-4" />
          
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start h-12 px-3 text-red-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className={`${itemIconSize} mr-3`} />
            <span className="font-medium">Sair</span>
          </Button>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
