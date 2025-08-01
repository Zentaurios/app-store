'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Search, 
  Check,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Folder,
  FolderOpen,
  Hash,
  Smartphone,
  ChevronDown,
  ChevronUp,
  Plus,
  X
} from 'lucide-react';
import type { Platform, AppType } from '../_types/create-app-types';
import type { Category, Subcategory, Tag } from '@/types/database';
import { 
  getCategories, 
  getSubcategoriesByCategory
} from '@/app/actions/create-app-actions';

interface ConfigurationStepProps {
  selectedCategory: Category | null;
  selectedSubcategory: Subcategory | null;
  selectedTags: Tag[];
  appType: AppType;
  selectedPlatforms: Platform[];
  onCategoryChange: (category: Category | null) => void;
  onSubcategoryChange: (subcategory: Subcategory | null) => void;
  onTagsChange: (tags: Tag[]) => void;
  onAppTypeChange: (appType: AppType) => void;
  onPlatformsChange: (platforms: Platform[]) => void;
  onConfigurationComplete?: () => void; // Add completion callback
  errors: Record<string, string>;
}

type ConfigStep = 'category' | 'subcategory' | 'tags' | 'platforms';

const CONFIG_STEPS: ConfigStep[] = ['category', 'subcategory', 'tags', 'platforms'];

const STEP_INFO = {
  category: {
    title: 'Choose Category',
    description: 'Select the main category for your app',
    icon: Folder,
    progress: 25
  },
  subcategory: {
    title: 'Choose Subcategory',
    description: 'Narrow down your app focus (optional)',
    icon: FolderOpen,
    progress: 50
  },
  tags: {
    title: 'Add Tags',
    description: 'Help users discover your app with relevant tags',
    icon: Hash,
    progress: 75
  },
  platforms: {
    title: 'Choose Platforms',
    description: 'Select where you want to deploy your app',
    icon: Smartphone,
    progress: 100
  }
};

const PLATFORM_INFO = {
  'base-app': {
    name: 'Base App',
    description: 'Native Base application with Minikit SDK integration',
    color: '#0052FF',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-700',
    recommended: true
  },
  'farcaster': {
    name: 'Farcaster Frame',
    description: 'Interactive frame for Farcaster social network',
    color: '#8B5CF6',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    textColor: 'text-purple-700',
    recommended: false
  },
  'telegram': {
    name: 'Telegram Mini App',
    description: 'Mini application within Telegram',
    color: '#0088CC',
    bgColor: 'bg-cyan-50',
    borderColor: 'border-cyan-200',
    textColor: 'text-cyan-700',
    recommended: false
  },
  'pwa': {
    name: 'Progressive Web App',
    description: 'Cross-platform web application',
    color: '#059669',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    textColor: 'text-green-700',
    recommended: true
  }
};

// All available platforms - not filtered by app type
const ALL_PLATFORMS: Platform[] = ['base-app', 'farcaster', 'telegram', 'pwa'];

const APP_TYPE_INFO = {
  'web3-dapp': {
    name: 'Web3 DApp',
    description: 'Decentralized application with blockchain integration',
    emoji: '🌐'
  },
  'social-app': {
    name: 'Social App',
    description: 'Social networking and communication platform',
    emoji: '👥'
  },
  'utility-app': {
    name: 'Utility App',
    description: 'Practical tools and productivity applications',
    emoji: '🔧'
  },
  'game': {
    name: 'Game',
    description: 'Interactive games and entertainment',
    emoji: '🎮'
  },
  'defi': {
    name: 'DeFi',
    description: 'Decentralized finance application',
    emoji: '💰'
  },
  'nft': {
    name: 'NFT',
    description: 'Non-fungible token marketplace or viewer',
    emoji: '🖼️'
  },
  'dao': {
    name: 'DAO',
    description: 'Decentralized autonomous organization tools',
    emoji: '🏛️'
  }
} as const;

export function ConfigurationStep({
  selectedCategory,
  selectedSubcategory,
  selectedTags,
  appType,
  selectedPlatforms,
  onCategoryChange,
  onSubcategoryChange,
  onTagsChange,
  onAppTypeChange,
  onPlatformsChange,
  onConfigurationComplete,
  errors
}: ConfigurationStepProps) {
  // Current sub-step state
  const [currentStep, setCurrentStep] = useState<ConfigStep>('category');
  
  // Data loading states
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);
  
  // UI states
  const [searchTerm, setSearchTerm] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [showAllCategories, setShowAllCategories] = useState(false);
  
  // Load categories on mount
  useEffect(() => {
    const loadCategories = async () => {
      try {
        setLoading(true);
        const categoriesData = await getCategories();
        setCategories(categoriesData);
      } catch (error) {
        console.error('Failed to load categories:', error);
      } finally {
        setLoading(false);
      }
    };

    loadCategories();
  }, []);

  // Validate and fix current step based on selections (for draft loading)
  useEffect(() => {
    // Only auto-correct if we're on a step that's impossible to reach
    // Don't auto-correct if user manually navigated backward
    
    // If we have a category and are on subcategory step, make sure subcategories are loaded
    if (selectedCategory && currentStep === 'subcategory' && subcategories.length === 0 && !loadingSubcategories) {
      loadSubcategories(selectedCategory.id);
    }
  }, [selectedCategory, currentStep, subcategories.length, loadingSubcategories]);

  // ENSURE PROPER STEP-BY-STEP FLOW - Never auto-advance
  // Users must manually click "Next" for each step to prevent confusion

  // Load subcategories when category is selected
  const loadSubcategories = async (categoryId: string) => {
    setLoadingSubcategories(true);
    try {
      const subcategoriesData = await getSubcategoriesByCategory(categoryId);
      setSubcategories(subcategoriesData);
    } catch (error) {
      console.error('Failed to load subcategories:', error);
    } finally {
      setLoadingSubcategories(false);
    }
  };

  // Handle category selection - ONLY update selection, don't change steps
  const handleCategorySelect = (category: Category) => {
    onCategoryChange(category);
    onSubcategoryChange(null); // Clear subcategory when category changes
    loadSubcategories(category.id);
    
    // Auto-set app type based on category (but don't change step)
    const categorySlug = category.slug;
    let mappedAppType: AppType = 'utility-app';
    
    if (categorySlug.includes('game')) {
      mappedAppType = 'game';
    } else if (categorySlug.includes('social')) {
      mappedAppType = 'social-app';
    } else if (categorySlug.includes('defi') || categorySlug.includes('finance')) {
      mappedAppType = 'defi';
    } else if (categorySlug.includes('nft')) {
      mappedAppType = 'nft';
    } else if (categorySlug.includes('dao')) {
      mappedAppType = 'dao';
    } else if (categorySlug.includes('web3')) {
      mappedAppType = 'web3-dapp';
    }
    
    onAppTypeChange(mappedAppType);
    
    // Set default platform to Base App if no platforms selected
    if (selectedPlatforms.length === 0) {
      onPlatformsChange(['base-app']);
    }
  };

  // Handle tag input
  const handleAddTag = () => {
    if (tagInput.trim() && selectedTags.length < 10) {
      // Create a temporary tag object (in a real app, you'd search/create in DB)
      const newTag: Tag = {
        id: `temp-${Date.now()}`,
        name: tagInput.trim(),
        slug: tagInput.trim().toLowerCase().replace(/\s+/g, '-'),
        description: null,
        color: '#6B7280',
        usage_count: 0,
        is_verified: false,
        created_by: null,
        search_vector: null,
        popularity_tier: 'new',
        last_used_at: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      
      onTagsChange([...selectedTags, newTag]);
      setTagInput('');
    }
  };

  // Handle platform toggle
  const handlePlatformToggle = (platform: Platform) => {
    const isSelected = selectedPlatforms.includes(platform);
    if (isSelected) {
      onPlatformsChange(selectedPlatforms.filter(p => p !== platform));
    } else {
      onPlatformsChange([...selectedPlatforms, platform]);
    }
  };

  // Navigation functions - ENFORCE step-by-step completion
  const canGoNext = () => {
    switch (currentStep) {
      case 'category':
        return !!selectedCategory;
      case 'subcategory':
        // Subcategory is optional, but encourage selection with "Other" option
        return true;
      case 'tags':
        return true; // Tags are optional
      case 'platforms':
        return selectedPlatforms.length > 0;
      default:
        return false;
    }
  };

  // Check if user can skip current step (only tags are skippable)
  const canSkip = () => {
    return currentStep === 'tags';
  };

  // Manual navigation only - user must click Next/Previous
  const handleNext = () => {
    const currentIndex = CONFIG_STEPS.indexOf(currentStep);
    
    // If we're on the last step and configuration is complete, trigger completion
    if (currentIndex === CONFIG_STEPS.length - 1 && canGoNext()) {
      if (onConfigurationComplete) {
        onConfigurationComplete();
      }
      return;
    }
    
    // Otherwise, advance to next step
    if (currentIndex < CONFIG_STEPS.length - 1 && canGoNext()) {
      setCurrentStep(CONFIG_STEPS[currentIndex + 1]);
    }
  };

  // Allow skipping optional steps
  const handleSkip = () => {
    if (canSkip()) {
      const currentIndex = CONFIG_STEPS.indexOf(currentStep);
      if (currentIndex < CONFIG_STEPS.length - 1) {
        setCurrentStep(CONFIG_STEPS[currentIndex + 1]);
      }
    }
  };

  const handlePrevious = () => {
    const currentIndex = CONFIG_STEPS.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(CONFIG_STEPS[currentIndex - 1]);
    }
  };

  const currentStepInfo = STEP_INFO[currentStep];
  const StepIcon = currentStepInfo.icon;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-8">
          <div className="text-center space-y-3">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#0052FF]" />
            <p className="text-sm text-muted-foreground">Loading configuration options...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#0052FF]/10">
              <StepIcon className="h-5 w-5 text-[#0052FF]" />
            </div>
            <div>
              <h2 className="text-xl font-semibold">{currentStepInfo.title}</h2>
              <p className="text-sm text-muted-foreground">{currentStepInfo.description}</p>
            </div>
          </div>
          <Badge variant="outline" className="text-[#0052FF] border-[#0052FF]">
            Step {CONFIG_STEPS.indexOf(currentStep) + 1} of {CONFIG_STEPS.length}
          </Badge>
        </div>
        
        <Progress value={currentStepInfo.progress} className="h-2" />
      </div>

      {/* Step Navigation Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        {CONFIG_STEPS.map((step, index) => {
          const stepInfo = STEP_INFO[step];
          const isActive = step === currentStep;
          const isCompleted = CONFIG_STEPS.indexOf(step) < CONFIG_STEPS.indexOf(currentStep) ||
            (step === 'category' && selectedCategory) ||
            (step === 'subcategory' && (selectedSubcategory || CONFIG_STEPS.indexOf(currentStep) > 1)) ||
            (step === 'tags' && CONFIG_STEPS.indexOf(currentStep) > 2) ||
            (step === 'platforms' && selectedPlatforms.length > 0);
          
          // Always allow going to category, and allow going to any previous step
          const canNavigateTo = step === 'category' || index <= CONFIG_STEPS.indexOf(currentStep);

          return (
            <React.Fragment key={step}>
              <button
                onClick={() => canNavigateTo && setCurrentStep(step)}
                disabled={!canNavigateTo}
                className={`px-3 py-1 rounded-md transition-colors ${
                  isActive 
                    ? 'bg-[#0052FF] text-white' 
                    : isCompleted 
                      ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                      : canNavigateTo
                        ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                }`}
              >
                {stepInfo.title}
              </button>
              {index < CONFIG_STEPS.length - 1 && (
                <ArrowRight className="h-4 w-4 text-gray-400" />
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Step Content */}
      <Card className="min-h-[500px]">
        <CardContent className="p-6">
          {/* Category Selection */}
          {currentStep === 'category' && (
            <div className="space-y-6">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search categories..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Error */}
              {errors.category_id && (
                <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                  <AlertTriangle className="h-4 w-4" />
                  {errors.category_id}
                </div>
              )}

              {/* Categories Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {categories
                  .filter(category =>
                    category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    (category.description && category.description.toLowerCase().includes(searchTerm.toLowerCase()))
                  )
                  .slice(0, showAllCategories ? undefined : 8)
                  .map((category) => (
                    <div
                      key={category.id}
                      className={`group p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                        selectedCategory?.id === category.id
                          ? 'ring-2 ring-[#0052FF] border-[#0052FF] bg-[#0052FF]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => handleCategorySelect(category)}
                    >
                      <div className="flex items-start gap-3">
                        <div className="text-2xl">{category.icon}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-sm">{category.name}</h3>
                            <Badge variant="outline" className="text-xs">
                              {category.app_count}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {category.description}
                          </p>
                        </div>
                        {selectedCategory?.id === category.id && (
                          <Check className="h-4 w-4 text-[#0052FF] flex-shrink-0" />
                        )}
                      </div>
                    </div>
                  ))}
              </div>

              {/* Show more/less */}
              {categories.length > 8 && (
                <div className="text-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllCategories(!showAllCategories)}
                  >
                    {showAllCategories ? (
                      <>
                        <ChevronUp className="h-4 w-4 mr-2" />
                        Show Less
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4 mr-2" />
                        Show All {categories.length} Categories
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* Subcategory Selection */}
          {currentStep === 'subcategory' && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-lg">
                  <div className="text-lg">{selectedCategory?.icon}</div>
                  <span className="font-medium text-blue-700">{selectedCategory?.name}</span>
                </div>
              </div>

              {loadingSubcategories ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-center space-y-3">
                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#0052FF]" />
                    <p className="text-sm text-muted-foreground">Loading subcategories...</p>
                  </div>
                </div>
              ) : subcategories.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {subcategories.map((subcategory) => (
                    <div
                      key={subcategory.id}
                      className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                        selectedSubcategory?.id === subcategory.id
                          ? 'ring-2 ring-[#0052FF] border-[#0052FF] bg-[#0052FF]/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => onSubcategoryChange(
                        selectedSubcategory?.id === subcategory.id ? null : subcategory
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-sm">{subcategory.name}</h3>
                            <Badge variant="outline" className="text-xs">
                              {subcategory.app_count}
                            </Badge>
                          </div>
                          {subcategory.description && (
                            <p className="text-xs text-muted-foreground">
                              {subcategory.description}
                            </p>
                          )}
                        </div>
                        {selectedSubcategory?.id === subcategory.id && (
                          <Check className="h-4 w-4 text-[#0052FF]" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No subcategories available for {selectedCategory?.name}.</p>
                  <p className="text-sm text-muted-foreground mt-1 mb-4">Please select "Other" or create a custom subcategory.</p>
                  
                  {/* Provide "Other" option when no subcategories exist */}
                  <div
                    className="inline-block p-4 rounded-lg border-2 border-dashed border-gray-300 cursor-pointer hover:border-gray-400 transition-colors"
                    onClick={() => {
                      const otherSubcategory: Subcategory = {
                        id: `other-${selectedCategory?.id}`,
                        name: 'Other',
                        slug: 'other',
                        description: 'Other apps in this category',
                        category_id: selectedCategory?.id || '',
                        sort_order: 999,
                        active: true,
                        app_count: 0,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString()
                      };
                      onSubcategoryChange(otherSubcategory);
                    }}
                  >
                    <div className="text-center">
                      <div className="text-2xl mb-2">📂</div>
                      <div className="font-medium">Other</div>
                      <div className="text-xs text-gray-500">General category</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tags Selection */}
          {currentStep === 'tags' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter a tag..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleAddTag()}
                    className="flex-1"
                  />
                  <Button 
                    onClick={handleAddTag}
                    disabled={!tagInput.trim() || selectedTags.length >= 10}
                    size="icon"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                
                <p className="text-sm text-muted-foreground">
                  {selectedTags.length}/10 tags added
                </p>
              </div>

              {selectedTags.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-medium">Selected Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedTags.map((tag) => (
                      <Badge
                        key={tag.id}
                        variant="secondary"
                        className="flex items-center gap-1 pr-1"
                      >
                        {tag.name}
                        <button
                          onClick={() => onTagsChange(selectedTags.filter(t => t.id !== tag.id))}
                          className="ml-1 hover:bg-red-100 rounded-full p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-center py-4">
                <p className="text-sm text-muted-foreground">
                  Tags help users discover your app. You can skip this step if you prefer.
                </p>
              </div>
            </div>
          )}

          {/* Platform Selection */}
          {currentStep === 'platforms' && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-lg">
                  <span className="text-lg">{APP_TYPE_INFO[appType].emoji}</span>
                  <span className="font-medium text-blue-700">{APP_TYPE_INFO[appType].name}</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Choose any platforms you want to target. The AI will handle platform-specific optimizations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {ALL_PLATFORMS.map((platform) => {
                  const platformInfo = PLATFORM_INFO[platform];
                  const isSelected = selectedPlatforms.includes(platform);
                  
                  return (
                    <div
                      key={platform}
                      className={`p-4 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                        isSelected
                          ? `ring-2 ${platformInfo.borderColor} bg-opacity-50 ${platformInfo.bgColor}`
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                      onClick={() => handlePlatformToggle(platform)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-medium">{platformInfo.name}</h3>
                            {platformInfo.recommended && (
                              <Badge variant="secondary" className="text-xs">
                                Recommended
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {platformInfo.description}
                          </p>
                        </div>
                        {isSelected && (
                          <Check className="h-5 w-5 text-[#0052FF]" />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedPlatforms.length === 0 && (
                <div className="text-center py-4 bg-amber-50 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-amber-500 mx-auto mb-2" />
                  <p className="text-sm text-amber-700">
                    Please select at least one platform to continue.
                  </p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={CONFIG_STEPS.indexOf(currentStep) === 0}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>

        <div className="text-sm text-muted-foreground">
          {CONFIG_STEPS.indexOf(currentStep) + 1} of {CONFIG_STEPS.length} steps
        </div>

        <div className="flex items-center gap-2">
          {canSkip() && (
            <Button
              variant="outline"
              onClick={handleSkip}
              disabled={CONFIG_STEPS.indexOf(currentStep) === CONFIG_STEPS.length - 1}
            >
              Skip
            </Button>
          )}
          <Button
            onClick={handleNext}
            disabled={!canGoNext()}
            className="bg-[#0052FF] hover:bg-[#0052FF]/90"
          >
            {CONFIG_STEPS.indexOf(currentStep) === CONFIG_STEPS.length - 1 ? 'Start Building →' : 'Next'}
            <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}