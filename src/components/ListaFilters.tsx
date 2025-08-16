
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, X, SortAsc, SortDesc } from 'lucide-react';

interface ListaFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  sortBy: 'data' | 'nome' | 'economia';
  onSortChange: (value: 'data' | 'nome' | 'economia') => void;
  sortOrder: 'asc' | 'desc';
  onSortOrderChange: (value: 'asc' | 'desc') => void;
  showConcluidas: boolean;
  onShowConcluidasChange: (value: boolean) => void;
  totalResults: number;
}

export default function ListaFilters({
  searchTerm,
  onSearchChange,
  sortBy,
  onSortChange,
  sortOrder,
  onSortOrderChange,
  showConcluidas,
  onShowConcluidasChange,
  totalResults
}: ListaFiltersProps) {
  const [showFilters, setShowFilters] = useState(false);

  const clearFilters = () => {
    onSearchChange('');
    onSortChange('data');
    onSortOrderChange('desc');
    onShowConcluidasChange(false);
  };

  const hasActiveFilters = searchTerm || sortBy !== 'data' || sortOrder !== 'desc' || showConcluidas;

  return (
    <div className="space-y-4">
      {/* Barra de busca principal */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar listas..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
          className={showFilters ? 'bg-accent' : ''}
        >
          <Filter className="h-4 w-4 mr-2" />
          Filtros
        </Button>
      </div>

      {/* Filtros expandidos */}
      {showFilters && (
        <div className="p-4 border rounded-lg bg-card space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Ordenar por</label>
              <Select value={sortBy} onValueChange={onSortChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="data">Data de criação</SelectItem>
                  <SelectItem value="nome">Nome</SelectItem>
                  <SelectItem value="economia">Economia</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Ordem</label>
              <Select value={sortOrder} onValueChange={onSortOrderChange}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="desc">
                    <div className="flex items-center">
                      <SortDesc className="h-4 w-4 mr-2" />
                      Decrescente
                    </div>
                  </SelectItem>
                  <SelectItem value="asc">
                    <div className="flex items-center">
                      <SortAsc className="h-4 w-4 mr-2" />
                      Crescente
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Mostrar</label>
              <Select value={showConcluidas.toString()} onValueChange={(v) => onShowConcluidasChange(v === 'true')}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="false">Apenas ativas</SelectItem>
                  <SelectItem value="true">Todas as listas</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {hasActiveFilters && (
            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Filtros ativos:</span>
                {searchTerm && (
                  <Badge variant="secondary" className="text-xs">
                    Busca: {searchTerm}
                  </Badge>
                )}
                {sortBy !== 'data' && (
                  <Badge variant="secondary" className="text-xs">
                    Ordenação: {sortBy}
                  </Badge>
                )}
                {showConcluidas && (
                  <Badge variant="secondary" className="text-xs">
                    Incluindo concluídas
                  </Badge>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <X className="h-4 w-4 mr-1" />
                Limpar
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Contador de resultados */}
      <div className="text-sm text-muted-foreground">
        {totalResults} {totalResults === 1 ? 'lista encontrada' : 'listas encontradas'}
      </div>
    </div>
  );
}
