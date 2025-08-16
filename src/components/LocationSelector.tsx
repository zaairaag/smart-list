import { useState, memo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Slider } from '@/components/ui/slider';
import { Separator } from '@/components/ui/separator';
import { MapPin, Navigation, Clock } from 'lucide-react';

interface Localizacao {
  id: string;
  nome: string;
  endereco: string;
  distancia: number; // em km
  tempoViagem: string;
  horarioFuncionamento: string;
  ativo: boolean;
}

interface LocationSelectorProps {
  onLocationChange?: (maxDistance: number, selectedStores: string[]) => void;
}

const LocationSelector = memo(function LocationSelector({ onLocationChange }: LocationSelectorProps) {
  const [distanciaMaxima, setDistanciaMaxima] = useState([10]);
  const [supermercadosSelecionados, setSupermercadosSelecionados] = useState<string[]>([]);

  // Mock data de supermercados próximos
  const supermercadosProximos: Localizacao[] = [
    {
      id: '1',
      nome: 'Continente Almada',
      endereco: 'Av. Dom Nuno Álvares Pereira, 2800-132 Almada',
      distancia: 1.2,
      tempoViagem: '5 min',
      horarioFuncionamento: '8:00 - 22:00',
      ativo: true
    },
    {
      id: '2',
      nome: 'Pingo Doce Forum',
      endereco: 'Forum Almada, Rua Elias Garcia, 2805-267 Almada',
      distancia: 2.1,
      tempoViagem: '8 min',
      horarioFuncionamento: '8:00 - 24:00',
      ativo: true
    },
    {
      id: '3',
      nome: 'Lidl Almada',
      endereco: 'Quinta do Conde, 2820-257 Charneca de Caparica',
      distancia: 4.7,
      tempoViagem: '12 min',
      horarioFuncionamento: '8:00 - 21:00',
      ativo: true
    },
    {
      id: '4',
      nome: 'El Corte Inglés',
      endereco: 'Av. António Bernardo Cabral de Macedo, 2770-219 Paço de Arcos',
      distancia: 8.3,
      tempoViagem: '18 min',
      horarioFuncionamento: '10:00 - 23:00',
      ativo: true
    },
    {
      id: '5',
      nome: 'Auchan Amadora',
      endereco: 'Av. Dom Pedro V, 2700-111 Amadora',
      distancia: 12.1,
      tempoViagem: '25 min',
      horarioFuncionamento: '8:30 - 22:30',
      ativo: false // Fora do raio selecionado
    }
  ];

  const supermercadosFiltrados = supermercadosProximos
    .filter(s => s.distancia <= distanciaMaxima[0])
    .map(s => ({ ...s, ativo: true }));

  const handleDistanceChange = useCallback((novaDistancia: number[]) => {
    setDistanciaMaxima(novaDistancia);
    const lojasFiltradas = supermercadosProximos
      .filter(s => s.distancia <= novaDistancia[0])
      .map(s => s.id);
    setSupermercadosSelecionados(lojasFiltradas);
    onLocationChange?.(novaDistancia[0], lojasFiltradas);
  }, [onLocationChange]);

  const toggleSupermercado = useCallback((id: string) => {
    const novaSeleção = supermercadosSelecionados.includes(id)
      ? supermercadosSelecionados.filter(s => s !== id)
      : [...supermercadosSelecionados, id];
    
    setSupermercadosSelecionados(novaSeleção);
    onLocationChange?.(distanciaMaxima[0], novaSeleção);
  }, [supermercadosSelecionados, onLocationChange, distanciaMaxima]);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="flex items-center space-x-2">
          <MapPin className="h-4 w-4" />
          <span>Próximo a mim</span>
          <Badge variant="secondary">{supermercadosFiltrados.length}</Badge>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80" align="start">
        <div className="space-y-4">
          <div className="flex items-center space-x-2">
            <Navigation className="h-4 w-4 text-primary" />
            <h4 className="font-medium">Supermercados próximos</h4>
          </div>

          {/* Controle de Distância */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Distância máxima</span>
              <span className="text-sm font-medium">{distanciaMaxima[0]} km</span>
            </div>
            <Slider
              value={distanciaMaxima}
              onValueChange={handleDistanceChange}
              max={20}
              min={1}
              step={0.5}
              className="w-full"
            />
          </div>

          <Separator />

          {/* Lista de Supermercados */}
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {supermercadosFiltrados.map((supermercado) => (
              <Card 
                key={supermercado.id}
                className={`cursor-pointer transition-all duration-200 hover:shadow-sm ${
                  supermercadosSelecionados.includes(supermercado.id) 
                    ? 'ring-2 ring-primary ring-opacity-50 bg-primary-light' 
                    : 'hover:bg-muted/50'
                }`}
                onClick={() => toggleSupermercado(supermercado.id)}
              >
                <CardContent className="p-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h5 className="font-medium text-sm truncate">
                          {supermercado.nome}
                        </h5>
                        <Badge variant="outline" className="text-xs">
                          {supermercado.distancia} km
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mb-1">
                        {supermercado.endereco}
                      </p>
                      <div className="flex items-center space-x-3 text-xs text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <Navigation className="h-3 w-3" />
                          <span>{supermercado.tempoViagem}</span>
                        </div>
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{supermercado.horarioFuncionamento}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {supermercadosFiltrados.length === 0 && (
            <div className="text-center py-4 text-muted-foreground">
              <MapPin className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
              <p className="text-sm">Nenhum supermercado encontrado</p>
              <p className="text-xs">Aumente o raio de pesquisa</p>
            </div>
          )}

          <Separator />

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{supermercadosFiltrados.length} lojas disponíveis</span>
            <span>{supermercadosSelecionados.length} selecionadas</span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
});

export default LocationSelector;