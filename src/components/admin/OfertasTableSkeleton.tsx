import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface OfertasTableSkeletonProps {
  rows?: number;
}

export function OfertasTableSkeleton({ rows = 20 }: OfertasTableSkeletonProps) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          {/* Cabeçalho da tabela */}
          <div className="grid grid-cols-12 gap-4 p-4 border-b bg-muted/50">
            <div className="col-span-2">
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-14" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-12" />
            </div>
            <div className="col-span-1">
              <Skeleton className="h-4 w-12" />
            </div>
          </div>

          {/* Linhas de dados */}
          {Array.from({ length: rows }, (_, index) => (
            <div 
              key={index}
              className={`grid grid-cols-12 gap-4 p-4 border-b ${
                index % 2 === 0 ? 'bg-background' : 'bg-muted/20'
              }`}
            >
              {/* Produto */}
              <div className="col-span-2 space-y-2">
                <Skeleton className="h-4 w-full" />
                <div className="flex gap-1">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-20" />
                </div>
              </div>

              {/* Supermercado */}
              <div className="col-span-1">
                <Skeleton className="h-4 w-full" />
              </div>

              {/* Categoria */}
              <div className="col-span-1">
                <Skeleton className="h-4 w-full" />
              </div>

              {/* Unidade */}
              <div className="col-span-1">
                <Skeleton className="h-4 w-8" />
              </div>

              {/* Marca */}
              <div className="col-span-1">
                <Skeleton className="h-4 w-12" />
              </div>

              {/* Preços */}
              <div className="col-span-1 space-y-1">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-16" />
              </div>

              {/* Desconto */}
              <div className="col-span-1">
                <Skeleton className="h-6 w-12" />
              </div>

              {/* Economia */}
              <div className="col-span-1">
                <Skeleton className="h-4 w-16" />
              </div>

              {/* Datas */}
              <div className="col-span-1 space-y-1">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-8" />
              </div>

              {/* Status */}
              <div className="col-span-1 space-y-2">
                <div className="flex items-center space-x-1">
                  <Skeleton className="h-5 w-8" />
                  <Skeleton className="h-5 w-12" />
                </div>
                <div className="flex items-center space-x-1">
                  <Skeleton className="h-5 w-8" />
                  <Skeleton className="h-3 w-12" />
                </div>
              </div>

              {/* Ações */}
              <div className="col-span-1">
                <div className="flex space-x-1">
                  <Skeleton className="h-8 w-8" />
                  <Skeleton className="h-8 w-8" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}