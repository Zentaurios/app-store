import { LucideIcon } from 'lucide-react';

interface ComingSoonPageProps {
  title: string;
  description: string;
  icon: LucideIcon;
  features?: string[];
}

export function ComingSoonPage({ title, description, icon: Icon, features }: ComingSoonPageProps) {
  return (
    <div className="space-y-6 min-h-screen">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-muted rounded-lg">
            <Icon className="h-6 w-6 text-muted-foreground" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        </div>
        <p className="text-muted-foreground max-w-2xl">
          {description}
        </p>
      </div>

      {/* Coming Soon Card */}
      <div className="max-w-2xl mx-auto text-center py-12">
        <div className="space-y-6">
          <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
            <Icon className="h-10 w-10 text-primary" />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-2xl font-bold">Coming Soon</h2>
            <p className="text-muted-foreground">
              We're working hard to bring you this feature. Stay tuned for updates!
            </p>
          </div>

          {features && features.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">What to expect:</h3>
              <ul className="space-y-2 text-sm text-muted-foreground text-left max-w-md mx-auto">
                {features.map((feature, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-muted rounded-full text-sm text-muted-foreground">
              <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
              In Development
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ComingSoonPage;