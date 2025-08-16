
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { categoriaService, Categoria } from '@/services/categoriaService';
import { useState, useEffect } from 'react';
import { 
  Apple, 
  Beef, 
  Milk, 
  Wheat, 
  Snowflake, 
  Cookie, 
  Store, 
  Sparkles,
  ShoppingCart,
  Package,
  Heart,
  Droplets
} from 'lucide-react';

interface CategoriaFilterProps {
  categoriaAtiva: string;
  onCategoriaChange: (categoria: string) => void;
}

const getCategoriaIcon = (categoria: string) => {
  const iconMap = {
    'todas': Store,
    'Açoughe e Peixaria': Beef,
    'Bebidas': Droplets,
    'Cereais e Grãos': Wheat,
    'Congelados': Snowflake,
    'Doces e Sobremesas': Cookie,
    'Frios e Laticínios': Milk,
    'Frutas e Verduras': Apple,
    'Higiene e Beleza': Sparkles,
    'Limpeza': Sparkles,
    'Mercearia': Package,
    'Padaria': Wheat,
    'Pet': Heart,
    'Outros': ShoppingCart
  };
  
  return iconMap[categoria] || ShoppingCart;
};

export default function CategoriaFilter({ categoriaAtiva = 'Todas', onCategoriaChange }: CategoriaFilterProps) {
  const [categorias, setCategorias] = useState<string[]>(['Todas']);

  useEffect(() => {
    const carregarCategorias = async () => {
      try {
        const categoriasData = await categoriaService.buscarCategorias();
        const nomesCategorias = ['Todas', ...categoriasData.map(c => c.nome)];
        setCategorias(nomesCategorias);
      } catch (error) {
        console.error('Erro ao carregar categorias:', error);
      }
    };

    carregarCategorias();
  }, []);
  
  return (
    <div className="px-4 py-3 bg-muted/30 border-b">
      <ScrollArea className="w-full">
        <div className="flex space-x-2 pb-2">
          {categorias.map((categoria) => (
            <Button
              key={categoria}
              variant={categoriaAtiva === categoria ? "default" : "outline"}
              size="sm"
              className="whitespace-nowrap gap-2 min-w-fit"
              onClick={() => onCategoriaChange(categoria)}
            >
              {categoria}
            </Button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
