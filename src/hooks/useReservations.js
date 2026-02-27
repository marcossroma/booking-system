import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'

export function useReservations(resourceId = null) {
  const { user } = useAuth()
  const [reservations, setReservations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchReservations = useCallback(async () => {
    try {
      setLoading(true)
      let query = supabase
        .from('reservations')
        .select(`
          *,
          resource:resources(id, name, type, location),
          user:profiles(id, full_name, email)
        `)
        .neq('status', 'cancelled')
        .order('start_time', { ascending: true })

      if (resourceId) {
        query = query.eq('resource_id', resourceId)
      }

      const { data, error } = await query

      if (error) throw error
      setReservations(data || [])
    } catch (err) {
      setError(err.message)
      console.error('Erro ao buscar reservas:', err)
    } finally {
      setLoading(false)
    }
  }, [resourceId])

  useEffect(() => {
    fetchReservations()

    const channel = supabase
      .channel('reservations-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'reservations',
          ...(resourceId && { filter: `resource_id=eq.${resourceId}` })
        },
        (payload) => {
          console.log('Realtime update:', payload)
          
          if (payload.eventType === 'INSERT') {
            fetchReservations()
          } else if (payload.eventType === 'UPDATE') {
            setReservations(prev => 
              prev.map(r => r.id === payload.new.id 
                ? { ...r, ...payload.new }
                : r
              )
            )
            fetchReservations()
          } else if (payload.eventType === 'DELETE') {
            setReservations(prev => 
              prev.filter(r => r.id !== payload.old.id)
            )
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [resourceId, fetchReservations])

  async function createReservation(reservationData) {
    if (!user) throw new Error('Usuário não autenticado')

    const { data, error } = await supabase
      .from('reservations')
      .insert({
        ...reservationData,
        user_id: user.id,
        status: 'pending'
      })
      .select(`
        *,
        resource:resources(id, name, type, location)
      `)
      .single()

    if (error) {
      if (error.message.includes('Conflito')) {
        throw new Error('Este horário já está reservado. Por favor, escolha outro.')
      }
      throw error
    }

    return data
  }

  async function updateReservation(id, updates, currentVersion) {
    const { data, error } = await supabase
      .from('reservations')
      .update({
        ...updates,
        version: currentVersion + 1
      })
      .eq('id', id)
      .eq('version', currentVersion)
      .select()
      .single()

    if (error) {
      if (error.message.includes('concorrência')) {
        throw new Error('A reserva foi modificada por outro usuário. Atualize a página.')
      }
      throw error
    }

    if (!data) {
      throw new Error('Conflito de concorrência: a reserva foi modificada por outro usuário.')
    }

    return data
  }

  async function confirmReservation(id, currentVersion) {
    return updateReservation(id, { status: 'confirmed' }, currentVersion)
  }

  async function cancelReservation(id, currentVersion) {
    return updateReservation(id, { status: 'cancelled' }, currentVersion)
  }

  async function deleteReservation(id) {
    const { error } = await supabase
      .from('reservations')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  return {
    reservations,
    loading,
    error,
    createReservation,
    updateReservation,
    confirmReservation,
    cancelReservation,
    deleteReservation,
    refresh: fetchReservations
  }
}
