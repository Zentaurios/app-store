'use client';

import { Button } from '@/components/ui/button';

interface DebugToolsProps {
      show: boolean;
    
}

export function DebugTools({ show }: DebugToolsProps) {
      if (!show) return null;
      
      return (
        <div className="flex gap-2">
          <Button
            onClick={() => {
              window.open('/api/debug/apps-list', '_blank');
            }}
            variant="outline"
            size="sm"
            className="text-xs"
          >
            Debug Apps List
          </Button>
        </div>
      );
    }
    