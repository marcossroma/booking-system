import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useResources() {
  const [resources, setResources] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchResources = useCallback(async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('resources')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setResources(data || [])
    } catch (err) {
      setError(err.message)
      console.error('Erro ao buscar recursos:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchResources()

    const channel = supabase
      .channel('resources-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'resources'
        },
        () => {
          fetchResources()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [fetchResources])

  async function createResource(resourceData) {
    const { data, error } = await supabase
      .from('resources')
      .insert(resourceData)
      .select()
      .single()

    if (error) throw error
    return data
  }

  async function updateResource(id, updates) {
    const { data, error } = await supabase
      .from('resources')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  }

  async function deleteResource(id) {
    const { error } = await supabase
      .from('resources')
      .update({ is_active: false })
      .eq('id', id)

    if (error) throw error
  }

  const getResourcesByType = useCallback((type) => {
    return resources.filter(r => r.type === type)
  }, [resources])

  const getResourceTypes = useCallback(() => {
    return [...new Set(resources.map(r => r.type))]
  }, [resources])

  return {
    resources,
    loading,
    error,
    createResource,
    updateResource,
    deleteResource,
    getResourcesByType,
    getResourceTypes,
    refresh: fetchResources
  }
}
