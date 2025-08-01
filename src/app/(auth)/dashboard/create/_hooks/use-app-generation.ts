'use client';

import { useState, useCallback, useEffect, useRef } from 'react';
import { 
  CreateAppState, 
  GenerationRequest, 
  GenerationResponse, 
  ChatStatusResponse,
  Platform,
  AppType,
  CategorySelection,
  ValidationResult,
  PlatformCompatibility,
  GeneratedApp,
  DeploymentStep,
  Category,
  Subcategory,
  Tag
} from '../_types/create-app-types';
import type { Category as DBCategory, Subcategory as DBSubcategory, Tag as DBTag } from '@/types/database';
import { enhancePrompt } from '../_lib/prompt-enhancement';
import { validatePlatformCompatibility } from '../_lib/platform-compatibility';

// Custom hook for managing the entire app generation workflow
export function useAppGeneration() {
  const [state, setState] = useState<CreateAppState>({
    // Step 1: Configuration - Updated to use CategorySelection with proper database types
    categorySelection: {
      category: null,
      subcategory: null,
      tags: []
    },
    appType: 'web3-dapp',
    selectedPlatforms: [],
    
    // Step 2: Generation
    userPrompt: '',
    enhancedPrompt: '',
    isGenerating: false,
    
    // Step 3: Preview & Validation
    generatedApp: null,
    
    // Step 4: Deployment Preparation
    isValidated: false,
    deploymentProvider: null,
    
    // UI State
    currentStep: 'configure',
    errors: {},
    warnings: {}
  });

  // Refs for cleanup and cancellation
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto-save functionality
  const autoSaveRef = useRef<NodeJS.Timeout | null>(null);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Auto-save draft every 30 seconds
  useEffect(() => {
    if (autoSaveRef.current) {
      clearTimeout(autoSaveRef.current);
    }

    autoSaveRef.current = setTimeout(() => {
      saveDraft();
    }, 30000);

    return () => {
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
      }
    };
  }, [state.userPrompt, state.selectedPlatforms, state.appType, state.categorySelection]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (autoSaveRef.current) {
        clearTimeout(autoSaveRef.current);
      }
    };
  }, []);

  // Save draft to localStorage with enhanced data
  const saveDraft = useCallback(async () => {
    try {
      const draftData = {
        userPrompt: state.userPrompt,
        appType: state.appType,
        selectedPlatforms: state.selectedPlatforms,
        categorySelection: {
          category: state.categorySelection.category ? {
            id: state.categorySelection.category.id,
            name: state.categorySelection.category.name,
            slug: state.categorySelection.category.slug,
            icon: state.categorySelection.category.icon,
            color: state.categorySelection.category.color
          } : null,
          subcategory: state.categorySelection.subcategory ? {
            id: state.categorySelection.subcategory.id,
            name: state.categorySelection.subcategory.name,
            slug: state.categorySelection.subcategory.slug,
            category_id: state.categorySelection.subcategory.category_id
          } : null,
          tags: state.categorySelection.tags.map(tag => ({
            id: tag.id,
            name: tag.name,
            slug: tag.slug,
            color: tag.color,
            usage_count: tag.usage_count,
            is_verified: tag.is_verified
          }))
        },
        currentStep: state.currentStep,
        timestamp: new Date().toISOString(),
        version: '2.0' // Updated version for new schema
      };
      
      localStorage.setItem('app-generation-draft', JSON.stringify(draftData));
      setLastSaved(new Date());
    } catch (error) {
      console.warn('Failed to save draft:', error);
    }
  }, [state]);

  // Load draft from localStorage with migration support
  const loadDraft = useCallback(() => {
    try {
      const draftJson = localStorage.getItem('app-generation-draft');
      if (draftJson) {
        const draft = JSON.parse(draftJson);
        
        // Handle legacy drafts (version 1.0 or no version)
        let categorySelection = draft.categorySelection;
        if (!categorySelection && draft.selectedCategory) {
          // Convert legacy format - create minimal category object
          categorySelection = {
            category: {
              id: 'legacy-category',
              name: draft.selectedCategory,
              slug: draft.selectedCategory,
              icon: '📱',
              color: '#6B7280',
              description: null,
              sort_order: 0,
              active: true,
              app_count: 0,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            } as DBCategory,
            subcategory: null,
            tags: []
          };
        }
        
        setState(prev => ({
          ...prev,
          userPrompt: draft.userPrompt || '',
          appType: draft.appType || 'web3-dapp',
          selectedPlatforms: draft.selectedPlatforms || [],
          currentStep: draft.currentStep || 'configure',
          categorySelection: categorySelection || {
            category: null,
            subcategory: null,
            tags: []
          }
        }));
        return true;
      }
    } catch (error) {
      console.warn('Failed to load draft:', error);
    }
    return false;
  }, []);

  // Clear draft
  const clearDraft = useCallback(() => {
    localStorage.removeItem('app-generation-draft');
    setLastSaved(null);
  }, []);

  // Update state with validation
  const updateState = useCallback((updates: Partial<CreateAppState>) => {
    setState(prev => {
      const newState = { ...prev, ...updates };
      
      // Clear related errors when fixing issues
      const clearedErrors = { ...newState.errors };
      if (updates.selectedPlatforms) {
        delete clearedErrors.supported_platforms;
        delete clearedErrors.platforms;
      }
      if (updates.userPrompt) {
        delete clearedErrors.generation_prompt;
        delete clearedErrors.prompt;
      }
      if (updates.categorySelection) {
        delete clearedErrors.category_id;
        delete clearedErrors.category;
      }
      if (updates.appType) {
        delete clearedErrors.app_type;
      }

      return {
        ...newState,
        errors: clearedErrors
      };
    });
  }, []);

  // Helper methods for category selection
  const setCategory = useCallback((category: DBCategory | null) => {
    setState(prev => ({
      ...prev,
      categorySelection: {
        category,
        subcategory: null, // Reset subcategory when category changes
        tags: prev.categorySelection.tags // Keep existing tags
      }
    }));
  }, []); // No dependencies needed since we use setState with function

  const setSubcategory = useCallback((subcategory: DBSubcategory | null) => {
    setState(prev => ({
      ...prev,
      categorySelection: {
        ...prev.categorySelection,
        subcategory
      }
    }));
  }, []); // No dependencies needed

  const addTag = useCallback((tag: DBTag) => {
    setState(prev => {
      const existingTags = prev.categorySelection.tags;
      if (!existingTags.find(t => t.id === tag.id) && existingTags.length < 10) {
        return {
          ...prev,
          categorySelection: {
            ...prev.categorySelection,
            tags: [...existingTags, tag]
          }
        };
      }
      return prev; // No change
    });
  }, []);

  const removeTag = useCallback((tagId: string) => {
    setState(prev => ({
      ...prev,
      categorySelection: {
        ...prev.categorySelection,
        tags: prev.categorySelection.tags.filter(t => t.id !== tagId)
      }
    }));
  }, []);

  const setTags = useCallback((tags: DBTag[]) => {
    setState(prev => ({
      ...prev,
      categorySelection: {
        ...prev.categorySelection,
        tags: tags.slice(0, 10) // Limit to 10 tags
      }
    }));
  }, []);

  // Validate platform compatibility
  const validateCompatibility = useCallback((
    platforms: Platform[], 
    appType: AppType
  ): PlatformCompatibility[] => {
    return validatePlatformCompatibility(platforms, appType);
  }, []);

  // Validate current state with enhanced validation
  const validateCurrentState = useCallback((): ValidationResult => {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Step 1: Configuration validation
    if (state.currentStep === 'configure' || state.currentStep === 'generate') {
      if (!state.categorySelection.category) {
        errors.push('Please select a category for your app');
      }
      
      if (state.selectedPlatforms.length === 0) {
        errors.push('Please select at least one target platform');
      } else if (state.selectedPlatforms.length > 3) {
        warnings.push('Selecting too many platforms may increase generation time and complexity');
      }

      // Platform compatibility check
      const compatibility = validateCompatibility(state.selectedPlatforms, state.appType);
      const incompatiblePlatforms = compatibility.filter(c => !c.compatible);
      
      if (incompatiblePlatforms.length > 0) {
        incompatiblePlatforms.forEach(({ platform, reason }) => {
          errors.push(`${platform} is not compatible with ${state.appType}: ${reason}`);
        });
      }

      // Tag validation
      if (state.categorySelection.tags.length > 10) {
        errors.push('Maximum 10 tags allowed');
      }
    }

    // Step 2: Generation validation
    if (state.currentStep === 'generate') {
      if (!state.userPrompt.trim()) {
        errors.push('Please describe what you want to build');
      } else if (state.userPrompt.trim().length < 20) {
        warnings.push('Consider adding more details to your description for better AI generation results');
      }

      // Advanced validation
      if (state.categorySelection.category && state.categorySelection.tags.length === 0) {
        warnings.push('Adding relevant tags can help the AI generate more targeted features');
      }

      if (state.selectedPlatforms.length === 1 && state.selectedPlatforms[0] === 'pwa') {
        warnings.push('PWA deployment can be complex. Consider starting with a simpler platform');
      }
    }

    // Step 3: Preview validation
    if (state.currentStep === 'preview') {
      if (!state.generatedApp) {
        errors.push('No generated app to preview');
      } else if (state.generatedApp.status !== 'completed') {
        errors.push('App generation is not complete');
      }
    }

    // Step 4: Deploy validation
    if (state.currentStep === 'deploy') {
      if (!state.isValidated) {
        errors.push('Please validate your app in the preview step before deploying');
      }
      if (!state.generatedApp?.demoUrl) {
        errors.push('App demo URL is required for deployment');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }, [state, validateCompatibility]);

  // Validate specific step
  const validateStep = useCallback((step: DeploymentStep): ValidationResult => {
    const currentStep = state.currentStep;
    setState(prev => ({ ...prev, currentStep: step }));
    const result = validateCurrentState();
    setState(prev => ({ ...prev, currentStep }));
    return result;
  }, [state.currentStep, validateCurrentState]);

  // Navigate to next step with validation
  const nextStep = useCallback(() => {
    const validation = validateCurrentState();
    
    if (!validation.isValid) {
      // Set errors in state using field names that match the form
      const errorObj: Record<string, string> = {};
      validation.errors.forEach((error, index) => {
        if (error.includes('category')) {
          errorObj.category_id = error;
        } else if (error.includes('platform')) {
          errorObj.supported_platforms = error;
        } else if (error.includes('describe')) {
          errorObj.generation_prompt = error;
        } else if (error.includes('app type')) {
          errorObj.app_type = error;
        } else {
          errorObj[`step_${index}`] = error;
        }
      });
      
      updateState({ 
        errors: errorObj,
        warnings: validation.warnings ? validation.warnings.reduce((acc, warning, index) => {
          acc[`warning_${index}`] = warning;
          return acc;
        }, {} as Record<string, string>) : {}
      });
      return false;
    }

    const steps: DeploymentStep[] = ['configure', 'generate', 'preview', 'deploy'];
    const currentIndex = steps.indexOf(state.currentStep);
    
    if (currentIndex < steps.length - 1) {
      updateState({ 
        currentStep: steps[currentIndex + 1],
        errors: {},
        warnings: validation.warnings ? validation.warnings.reduce((acc, warning, index) => {
          acc[`warning_${index}`] = warning;
          return acc;
        }, {} as Record<string, string>) : {}
      });
      return true;
    }
    
    return false;
  }, [state.currentStep, validateCurrentState, updateState]);

  // Navigate to previous step
  const previousStep = useCallback(() => {
    const steps: DeploymentStep[] = ['configure', 'generate', 'preview', 'deploy'];
    const currentIndex = steps.indexOf(state.currentStep);
    
    if (currentIndex > 0) {
      updateState({ 
        currentStep: steps[currentIndex - 1],
        errors: {},
        warnings: {}
      });
    }
  }, [state.currentStep, updateState]);

  // Go to specific step
  const goToStep = useCallback((step: DeploymentStep) => {
    const steps: DeploymentStep[] = ['configure', 'generate', 'preview', 'deploy'];
    const targetIndex = steps.indexOf(step);
    const currentIndex = steps.indexOf(state.currentStep);
    
    // Only allow going back or to the next valid step
    if (targetIndex <= currentIndex || targetIndex === currentIndex + 1) {
      updateState({ 
        currentStep: step,
        errors: {},
        warnings: {}
      });
    }
  }, [state.currentStep, updateState]);

  // Enhanced prompt generation with database context
  const generateEnhancedPrompt = useCallback(async () => {
    if (!state.userPrompt.trim() || !state.categorySelection.category) return '';

    try {
      const enhanced = await enhancePrompt({
        userPrompt: state.userPrompt,
        appType: state.appType,
        platforms: state.selectedPlatforms,
        category: state.categorySelection.category.slug as any, // Legacy compatibility
        subcategory: state.categorySelection.subcategory?.slug,
        tags: state.categorySelection.tags.map(tag => tag.name),
        categoryContext: {
          name: state.categorySelection.category.name,
          description: state.categorySelection.category.description || '',
          color: state.categorySelection.category.color
        }
      });

      updateState({ enhancedPrompt: enhanced });
      return enhanced;
    } catch (error) {
      console.error('Failed to enhance prompt:', error);
      return state.userPrompt; // Fallback to original prompt
    }
  }, [state.userPrompt, state.appType, state.selectedPlatforms, state.categorySelection, updateState]);

  // Start app generation with database integration
  const startGeneration = useCallback(async (): Promise<boolean> => {
    // Validate before starting
    const validation = validateCurrentState();
    if (!validation.isValid) {
      updateState({ 
        errors: validation.errors.reduce((acc, error, index) => {
          if (error.includes('category')) {
            acc.category_id = error;
          } else if (error.includes('platform')) {
            acc.supported_platforms = error;
          } else if (error.includes('describe')) {
            acc.generation_prompt = error;
          } else {
            acc[`gen_${index}`] = error;
          }
          return acc;
        }, {} as Record<string, string>)
      });
      return false;
    }

    try {
      updateState({ isGenerating: true, errors: {} });

      // Generate enhanced prompt
      const enhanced = await generateEnhancedPrompt();
      
      // Create abort controller for this generation
      abortControllerRef.current = new AbortController();

      // Make generation request with database IDs
      const request: GenerationRequest = {
        prompt: enhanced || state.userPrompt,
        appType: state.appType,
        selectedPlatforms: state.selectedPlatforms,
        categoryId: state.categorySelection.category!.id,
        subcategoryId: state.categorySelection.subcategory?.id,
        tags: state.categorySelection.tags.map(tag => tag.id)
      };

      const response = await fetch('/api/creator/v0/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        credentials: 'same-origin', // Include cookies for auth
        signal: abortControllerRef.current.signal
      });

      if (!response.ok) {
        let errorMessage = `Generation failed: ${response.statusText}`;
        let errorDetails = '';
        
        try {
          const errorData = await response.json();
          if (errorData && errorData.error) {
            errorMessage = errorData.error;
            if (errorData.details) {
              errorDetails = errorData.details;
            }
          } else if (errorData && errorData.message) {
            errorMessage = errorData.message;
          }
        } catch (parseError) {
          // If JSON parsing fails, try to get error text
          console.warn('Failed to parse error response:', parseError);
          
          try {
            const errorText = await response.text();
            if (errorText && errorText.trim()) {
              errorMessage = `Generation failed: ${errorText.slice(0, 200)}`;
            }
          } catch (textError) {
            console.warn('Failed to get error text:', textError);
          }
        }
        
        // Log the full error for debugging
        console.error('API Error Details:', {
          status: response.status,
          statusText: response.statusText,
          message: errorMessage,
          details: errorDetails
        });
        
        throw new Error(errorMessage);
      }

      const result: GenerationResponse = await response.json();
      
      // Start polling for status
      startStatusPolling(result.chatId);
      
      updateState({
        generatedApp: {
          id: result.appId,
          chatId: result.chatId,
          status: 'generating'
        }
      });

      return true;
    } catch (error: any) {
      console.error('Generation failed:', error);
      
      if (error.name === 'AbortError') {
        updateState({ 
          isGenerating: false,
          errors: { generation: 'Generation was cancelled' }
        });
      } else {
        updateState({ 
          isGenerating: false,
          errors: { generation: error.message || 'Failed to start generation. Please try again.' }
        });
      }
      
      return false;
    }
  }, [validateCurrentState, updateState, generateEnhancedPrompt, state]);

  // Start status polling with exponential backoff
  const startStatusPolling = useCallback((chatId: string) => {
    let pollCount = 0;
    const maxPolls = 60; // 5 minute timeout (5s intervals)
    
    const poll = async () => {
      try {
        const response = await fetch(`/api/creator/v0/chat/${chatId}/status`, {
          credentials: 'same-origin' // Include cookies for auth
        });
        if (!response.ok) throw new Error('Status check failed');
        
        const status: ChatStatusResponse = await response.json();
        
        console.log('📊 Polling status update:', {
          chatId,
          status: status.status,
          demoUrl: status.demoUrl,
          hasDemo: !!status.demoUrl
        });
        
        updateState(prev => {
          console.log('🔄 State update - Before:', {
            prevGeneratedApp: prev.generatedApp,
            prevIsGenerating: prev.isGenerating
          });
          
          const newState = {
            ...prev,
            generatedApp: prev.generatedApp ? {
              ...prev.generatedApp,
              status: status.status,
              demoUrl: status.demoUrl
            } : null
          };
          
          console.log('🔄 State update - After:', {
            newGeneratedApp: newState.generatedApp,
            newIsGenerating: newState.isGenerating
          });
          
          return newState;
        });

        if (status.status === 'completed') {
          console.log('✅ Generation completed! Demo URL:', status.demoUrl);
          updateState(prev => {
            console.log('🏁 Completion state update - Before:', {
              prevIsGenerating: prev.isGenerating,
              prevGeneratedApp: prev.generatedApp
            });
            
            const newState = { 
              ...prev,
              isGenerating: false
              // Don't change currentStep - let the UI handle the display
            };
            
            console.log('🏁 Completion state update - After:', {
              newIsGenerating: newState.isGenerating,
              newGeneratedApp: newState.generatedApp
            });
            
            return newState;
          });
          clearDraft(); // Clear draft on successful completion
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        } else if (status.status === 'failed') {
          updateState({ 
            isGenerating: false,
            errors: { generation: status.error || 'Generation failed. Please try again.' }
          });
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        } else if (pollCount >= maxPolls) {
          updateState({ 
            isGenerating: false,
            errors: { generation: 'Generation timed out. This may be due to high server load. Please try again.' }
          });
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        }
        
        pollCount++;
      } catch (error) {
        console.error('Status polling error:', error);
        pollCount++;
        
        if (pollCount >= maxPolls) {
          updateState({ 
            isGenerating: false,
            errors: { generation: 'Lost connection during generation. Please check your internet connection and try again.' }
          });
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
        }
      }
    };

    // Start polling every 5 seconds
    pollingIntervalRef.current = setInterval(poll, 5000);
    
    // Initial poll
    poll();
  }, [updateState, clearDraft]);

  // Cancel generation
  const cancelGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }

    updateState({ 
      isGenerating: false,
      generatedApp: null,
      errors: { generation: 'Generation cancelled by user' }
    });
  }, [updateState]);

  // Reset entire state
  const resetState = useCallback(() => {
    // Cancel any ongoing generation
    cancelGeneration();
    
    // Clear draft
    clearDraft();
    
    // Reset to initial state
    setState({
      categorySelection: {
        category: null,
        subcategory: null,
        tags: []
      },
      appType: 'web3-dapp',
      selectedPlatforms: [],
      userPrompt: '',
      enhancedPrompt: '',
      isGenerating: false,
      generatedApp: null,
      isValidated: false,
      deploymentProvider: null,
      currentStep: 'configure',
      errors: {},
      warnings: {}
    });
  }, [cancelGeneration, clearDraft]);

  // Retry generation with same parameters
  const retryGeneration = useCallback(async (): Promise<boolean> => {
    updateState({ 
      isGenerating: false,
      generatedApp: null,
      errors: {},
      warnings: {}
    });
    
    // Small delay to allow UI to update
    await new Promise(resolve => setTimeout(resolve, 500));
    
    return startGeneration();
  }, [updateState, startGeneration]);

  // Calculate completion percentage
  const completionPercentage = useCallback(() => {
    const steps: DeploymentStep[] = ['configure', 'generate', 'preview', 'deploy'];
    const currentIndex = steps.indexOf(state.currentStep);
    
    let basePercentage = (currentIndex) * 25;
    
    // Add progress within current step
    if (state.currentStep === 'configure') {
      let configProgress = 0;
      if (state.categorySelection.category) configProgress += 25;
      if (state.appType) configProgress += 25;
      if (state.selectedPlatforms.length > 0) configProgress += 25;
      if (state.categorySelection.tags.length > 0) configProgress += 25;
      basePercentage += (configProgress / 4);
    } else if (state.currentStep === 'generate') {
      if (state.userPrompt.trim()) basePercentage += 10;
      if (state.isGenerating) basePercentage += 10;
      if (state.generatedApp?.status === 'completed') basePercentage += 5;
    } else if (state.currentStep === 'preview') {
      if (state.generatedApp?.demoUrl) basePercentage += 15;
      if (state.isValidated) basePercentage += 10;
    }
    
    return Math.min(basePercentage, 100);
  }, [state]);

  return {
    // State
    state,
    lastSaved,
    
    // State management
    updateState,
    resetState,
    
    // Navigation
    nextStep,
    previousStep,
    goToStep,
    
    // Category & tag management
    setCategory,
    setSubcategory,
    addTag,
    removeTag,
    setTags,
    
    // Validation
    validateCurrentState,
    validateStep,
    validateCompatibility,
    
    // Generation
    startGeneration,
    cancelGeneration,
    retryGeneration,
    generateEnhancedPrompt,
    
    // Draft management
    saveDraft,
    loadDraft,
    clearDraft,
    
    // Computed properties
    isValid: validateCurrentState().isValid,
    canProceed: validateCurrentState().isValid && !state.isGenerating,
    hasErrors: Object.keys(state.errors).length > 0,
    hasWarnings: Object.keys(state.warnings).length > 0,
    completionPercentage: completionPercentage()
  };
}

export default useAppGeneration;