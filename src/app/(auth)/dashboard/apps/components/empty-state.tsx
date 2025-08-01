'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Sparkles } from 'lucide-react';
import Link from 'next/link';

export function EmptyState() {
  return (
    <Card className="border-dashed border-2 border-muted-foreground/25">
      <CardContent className="flex flex-col items-center justify-center py-16 px-8 text-center">
        <div className="rounded-full bg-muted p-4 mb-6">
          <Sparkles className="w-8 h-8 text-muted-foreground" />
        </div>
        
        <h3 className="text-2xl font-semibold mb-3">No apps yet</h3>
        
        <p className="text-muted-foreground mb-8 max-w-md leading-relaxed">
          You haven't created any apps yet. Start by generating your first mini app using our AI-powered builder.
        </p>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <Button asChild size="lg" className="gap-2">
            <Link href="/dashboard/create">
              <Plus className="w-5 h-5" />
              Create Your First App
            </Link>
          </Button>
          
          <Button asChild variant="outline" size="lg">
            <Link href="/dashboard">
              Back to Dashboard
            </Link>
          </Button>
        </div>
        
        <div className="mt-8 text-sm text-muted-foreground">
          <p>Get started by choosing a category and describing your app idea</p>
        </div>
      </CardContent>
    </Card>
  );
}
