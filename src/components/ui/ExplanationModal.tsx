
import * as React from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExplanationModalProps {
  title: string;
  content: string;
  formula?: string;
  example?: string;
  className?: string;
  triggerClassName?: string;
}

export function ExplanationModal({ 
  title, 
  content, 
  formula, 
  example, 
  className,
  triggerClassName 
}: ExplanationModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Info 
          className={cn(
            "h-3 w-3 text-muted-foreground hover:text-primary cursor-pointer transition-colors",
            triggerClassName
          )} 
        />
      </DialogTrigger>
      <DialogContent className={cn("sm:max-w-md", className)}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Info className="h-4 w-4 text-primary" />
            {title}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {content}
          </p>
          
          {formula && (
            <div className="bg-muted/50 p-3 rounded-lg">
              <h4 className="text-xs font-medium text-foreground mb-1">Como calculamos:</h4>
              <code className="text-xs text-muted-foreground">{formula}</code>
            </div>
          )}
          
          {example && (
            <div className="border-l-2 border-primary/20 pl-3">
              <h4 className="text-xs font-medium text-foreground mb-1">Exemplo:</h4>
              <p className="text-xs text-muted-foreground">{example}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
