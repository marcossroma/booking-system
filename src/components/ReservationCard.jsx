import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Calendar, Clock, MapPin, User, Check, X, Loader2 } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'

const statusConfig = {
  pending: {
    label: 'Pendente',
    class: 'badge-pending'
  },
  confirmed: {
    label: 'Confirmada',
    class: 'badge-confirmed'
  },
  cancelled: {
    label: 'Cancelada',
    class: 'badge-cancelled'
  }
}

export default function ReservationCard({
  reservation,
  onConfirm,
  onCancel,
  showActions = true,
  compact = false
}) {
  const { user, isAdmin } = useAuth()
  const [loading, setLoading] = useState(null)

  const isOwner = user?.id === reservation.user_id
  const canManage = isOwner || isAdmin
  const isPending = reservation.status === 'pending'
  const status = statusConfig[reservation.status]

  const handleConfirm = async () => {
    if (!onConfirm) return
    setLoading('confirm')
    try {
      await onConfirm(reservation.id, reservation.version)
    } finally {
      setLoading(null)
    }
  }

  const handleCancel = async () => {
    if (!onCancel) return
    setLoading('cancel')
    try {
      await onCancel(reservation.id, reservation.version)
    } finally {
      setLoading(null)
    }
  }

  if (compact) {
    return (
      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-primary-500"></div>
          <div>
            <p className="text-sm font-medium text-gray-900">{reservation.title}</p>
            <p className="text-xs text-gray-500">
              {format(new Date(reservation.start_time), 'HH:mm')} -{' '}
              {format(new Date(reservation.end_time), 'HH:mm')}
            </p>
          </div>
        </div>
        <span className={status.class}>{status.label}</span>
      </div>
    )
  }

  return (
    <div className="card hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">{reservation.title}</h3>
          <p className="text-sm text-gray-500">{reservation.resource?.name}</p>
        </div>
        <span className={status.class}>{status.label}</span>
      </div>

      <div className="space-y-2 text-sm text-gray-600">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span>
            {format(new Date(reservation.start_time), "EEEE, dd 'de' MMMM", {
              locale: ptBR
            })}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-gray-400" />
          <span>
            {format(new Date(reservation.start_time), 'HH:mm')} -{' '}
            {format(new Date(reservation.end_time), 'HH:mm')}
          </span>
        </div>
        {reservation.resource?.location && (
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-gray-400" />
            <span>{reservation.resource.location}</span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-gray-400" />
          <span>{reservation.user?.full_name || reservation.user?.email}</span>
        </div>
      </div>

      {reservation.description && (
        <p className="mt-3 text-sm text-gray-500 border-t border-gray-100 pt-3">
          {reservation.description}
        </p>
      )}

      {showActions && canManage && isPending && (
        <div className="flex gap-2 mt-4 pt-4 border-t border-gray-100">
          <button
            onClick={handleConfirm}
            disabled={loading !== null}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {loading === 'confirm' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            Confirmar
          </button>
          <button
            onClick={handleCancel}
            disabled={loading !== null}
            className="btn-danger flex-1 flex items-center justify-center gap-2"
          >
            {loading === 'cancel' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <X className="w-4 h-4" />
            )}
            Cancelar
          </button>
        </div>
      )}
    </div>
  )
}
