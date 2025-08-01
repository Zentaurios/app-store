'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Sparkles, Lightbulb, Zap } from 'lucide-react';

type Platform = 'base-app' | 'farcaster' | 'telegram' | 'pwa';

interface GenerationFormProps {
  onGenerate: (prompt: string) => void;
  disabled?: boolean;
  platform: Platform;
}

const EXAMPLE_PROMPTS = {
  'base-app': [
    "Create a DeFi yield farming dashboard where users can stake tokens and view rewards",
    "Build a NFT marketplace for digital art with bidding and instant purchase options",
    "Make a social trading platform where users can copy successful traders' strategies"
  ],
  'farcaster': [
    "Create a Frame that lets users mint a custom NFT with their Farcaster profile",
    "Build a prediction market Frame for upcoming crypto events",
    "Make a collaborative playlist Frame where users vote on the next song"
  ],
  'telegram': [
    "Create a crypto price tracking bot with portfolio management",
    "Build a group expense splitter for friends sharing costs",
    "Make a daily habit tracker with streak rewards and social features"
  ],
  'pwa': [
    "Create an offline-first note-taking app with sync when online",
    "Build a fitness tracker that works on phones, tablets, and smart TVs",
    "Make a local-first todo app with family sharing capabilities"
  ]
};

export function GenerationForm({ onGenerate, disabled, platform }: GenerationFormProps) {
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || disabled) return;

    setIsLoading(true);
    try {
      await onGenerate(prompt.trim());
    } finally {
      setIsLoading(false);
    }
  };

  const handleExampleClick = (example: string) => {
    setPrompt(example);
  };

  const examples = EXAMPLE_PROMPTS[platform];

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="prompt" className="text-sm font-medium">
            Describe your app idea
          </Label>
          <Textarea
            id="prompt"
            placeholder={`Describe the ${platform.replace('-', ' ')} you want to create. Be specific about features, design, and functionality...`}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={disabled}
            className="min-h-[120px] resize-none"
            required
          />
          <p className="text-xs text-muted-foreground">
            Tip: Be specific about features, design preferences, and user interactions for better results.
          </p>
        </div>

        <Button
          type="submit"
          disabled={!prompt.trim() || disabled || isLoading}
          className="w-full h-12 text-base"
          size="lg"
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Generating...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Generate App with AI
            </div>
          )}
        </Button>
      </form>

      {/* Example Prompts */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
          <Lightbulb className="h-4 w-4" />
          Need inspiration? Try these examples:
        </div>
        
        <div className="space-y-2">
          {examples.map((example, index) => (
            <Card
              key={index}
              className="cursor-pointer hover:shadow-md transition-shadow border-dashed hover:border-solid"
              onClick={() => handleExampleClick(example)}
            >
              <CardContent className="p-3">
                <div className="flex items-start gap-3">
                  <Zap className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {example}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
