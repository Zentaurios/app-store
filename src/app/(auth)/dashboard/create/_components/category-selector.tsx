'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Loader2, CheckCircle } from 'lucide-react'
import { getCategories, getSubcategoriesByCategory } from '../_lib/create-app-actions'
import type { 
  Category, 
  Subcategory, 
  CategorySelectionForm,
  CategorySelectorProps 
} from '../_types/create-app-types'

export function CategorySelector({
  value,
  onChange,
  error,
  disabled = false,
  required = true,
  showSubcategories = true,
  className
}: CategorySelectorProps & { className?: string }) {
  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<Subcategory[]>([])
  const [loading, setLoading] = useState(true)
  const [subcategoriesLoading, setSubcategoriesLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Load categories on mount
  useEffect(() => {
    async function loadCategories() {
      try {
        setLoading(true)
        const response = await getCategories()
        
        if (response.success && response.data) {
          setCategories(response.data)
        } else {
          setLoadError(response.error || 'Failed to load categories')
        }
      } catch (err) {
        setLoadError('Failed to load categories')
        console.error('Error loading categories:', err)
      } finally {
        setLoading(false)
      }
    }

    loadCategories()
  }, [])

  // Load subcategories when category changes
  useEffect(() => {
    async function loadSubcategories(categoryId: string) {
      try {
        setSubcategoriesLoading(true)
        const response = await getSubcategoriesByCategory(categoryId)
        
        if (response.success && response.data) {
          setSubcategories(response.data)
        } else {
          setSubcategories([])
          console.error('Failed to load subcategories:', response.error)
        }
      } catch (err) {
        setSubcategories([])
        console.error('Error loading subcategories:', err)
      } finally {
        setSubcategoriesLoading(false)
      }
    }

    if (value?.category_id) {
      loadSubcategories(value.category_id)
    } else {
      setSubcategories([])
    }
  }, [value?.category_id])

  const selectedCategory = categories.find(cat => cat.id === value?.category_id)
  const selectedSubcategory = subcategories.find(sub => sub.id === value?.subcategory_id)

  const handleCategoryChange = (categoryId: string) => {
    const newSelection: CategorySelectionForm = {
      category_id: categoryId,
      subcategory_id: null // Reset subcategory when category changes
    }
    onChange(newSelection)
  }

  const handleSubcategoryChange = (subcategoryId: string | null) => {
    if (!value?.category_id) return
    
    const newSelection: CategorySelectionForm = {
      category_id: value.category_id,
      subcategory_id: subcategoryId || null
    }
    onChange(newSelection)
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (loadError) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="text-red-600">Error Loading Categories</CardTitle>
          <CardDescription>{loadError}</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Category Selection
          {value?.category_id && <CheckCircle className="h-5 w-5 text-green-600" />}
          {required && <span className="text-red-500">*</span>}
        </CardTitle>
        <CardDescription>
          Choose the primary category and subcategory for your app. This helps users discover your app.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Category Selection */}
        <div className="space-y-2">
          <Label htmlFor="category" className="text-sm font-medium">
            Primary Category {required && <span className="text-red-500">*</span>}
          </Label>
          <Select
            value={value?.category_id || ''}
            onValueChange={handleCategoryChange}
            disabled={disabled}
          >
            <SelectTrigger 
              id="category"
              className={error ? 'border-red-500' : ''}
            >
              <SelectValue placeholder="Select a category..." />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem 
                  key={category.id} 
                  value={category.id}
                  className="flex items-center gap-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{category.icon}</span>
                    <div className="flex flex-col">
                      <span className="font-medium">{category.name}</span>
                      {category.description && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          {category.description}
                        </span>
                      )}
                    </div>
                    <Badge 
                      variant="secondary" 
                      style={{ backgroundColor: category.color + '20', color: category.color }}
                      className="ml-auto"
                    >
                      {category.app_count} apps
                    </Badge>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {/* Selected Category Display */}
          {selectedCategory && (
            <div className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <span className="text-2xl">{selectedCategory.icon}</span>
              <div className="flex-1">
                <h4 className="font-medium" style={{ color: selectedCategory.color }}>
                  {selectedCategory.name}
                </h4>
                {selectedCategory.description && (
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {selectedCategory.description}
                  </p>
                )}
              </div>
              <Badge 
                variant="outline"
                style={{ borderColor: selectedCategory.color, color: selectedCategory.color }}
              >
                {selectedCategory.app_count} apps
              </Badge>
            </div>
          )}
        </div>

        {/* Subcategory Selection */}
        {showSubcategories && value?.category_id && (
          <div className="space-y-2">
            <Label htmlFor="subcategory" className="text-sm font-medium">
              Subcategory (Optional)
            </Label>
            {subcategoriesLoading ? (
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
            ) : subcategories.length > 0 ? (
              <Select
                value={value?.subcategory_id || ''}
                onValueChange={(val) => handleSubcategoryChange(val || null)}
                disabled={disabled}
              >
                <SelectTrigger id="subcategory">
                  <SelectValue placeholder="Select a subcategory (optional)..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No subcategory</SelectItem>
                  {subcategories.map((subcategory) => (
                    <SelectItem key={subcategory.id} value={subcategory.id}>
                      <div className="flex items-center justify-between w-full">
                        <div className="flex flex-col">
                          <span className="font-medium">{subcategory.name}</span>
                          {subcategory.description && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                              {subcategory.description}
                            </span>
                          )}
                        </div>
                        <Badge variant="secondary" className="ml-2">
                          {subcategory.app_count} apps
                        </Badge>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg text-sm text-gray-600 dark:text-gray-300">
                No subcategories available for this category.
              </div>
            )}

            {/* Selected Subcategory Display */}
            {selectedSubcategory && (
              <div className="flex items-center gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <div className="flex-1">
                  <h5 className="font-medium text-blue-900 dark:text-blue-100">
                    {selectedSubcategory.name}
                  </h5>
                  {selectedSubcategory.description && (
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      {selectedSubcategory.description}
                    </p>
                  )}
                </div>
                <Badge variant="outline" className="border-blue-400 text-blue-700 dark:text-blue-300">
                  {selectedSubcategory.app_count} apps
                </Badge>
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Category Guidelines */}
        {selectedCategory && (
          <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg">
            <h4 className="font-medium text-amber-900 dark:text-amber-100 mb-2">
              📋 Category Guidelines
            </h4>
            <div className="text-sm text-amber-800 dark:text-amber-200 space-y-1">
              <p>• Make sure your app fits clearly within the <strong>{selectedCategory.name}</strong> category</p>
              <p>• Use relevant tags to help users find your app within this category</p>
              <p>• Consider how users would expect to find your app when browsing</p>
              {selectedSubcategory && (
                <p>• Your app will be listed in the <strong>{selectedSubcategory.name}</strong> subcategory</p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
