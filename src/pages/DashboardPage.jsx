import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useReservations } from '../hooks/useReservations'
import { useResources } from '../hooks/useResources'
import ReservationCard from '../components/ReservationCard'
import { useToast } from '../components/Toast'
import {
  Calendar,
  Clock,
  TrendingUp,
  Plus,
  AlertCircle,
  CheckCircle,
  XCircle
} from 'lucide-react'
import { format, isToday, isTomorrow, isThisWeek, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function DashboardPage() {
  const { profile } = useAuth()
  const { reservations, loading, confirmReservation, cancelReservation } = useReservations()
  const { resources } = useResources()
  const toast = useToast()

  const stats = useMemo(() => {
    const pending = reservations.filter(r => r.status === 'pending').length
    const confirmed = reservations.filter(r => r.status === 'confirmed').length
    const today = reservations.filter(r => isToday(parseISO(r.start_time))).length
    const thisWeek = reservations.filter(r => isThisWeek(parseISO(r.start_time))).length

    return { pending, confirmed, today, thisWeek }
  }, [reservations])

  const upcomingReservations = useMemo(() => {
    return reservations
      .filter(r => new Date(r.start_time) >= new Date())
      .slice(0, 5)
  }, [reservations])

  const todayReservations = useMemo(() => {
    return reservations.filter(r => isToday(parseISO(r.start_time)))
  }, [reservations])

  const handleConfirm = async (id, version) => {
    try {
      await confirmReservation(id, version)
      toast.success('Reserva confirmada com sucesso!')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleCancel = async (id, version) => {
    try {
      await cancelReservation(id, version)
      toast.success('Reserva cancelada.')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Bom dia'
    if (hour < 18) return 'Boa tarde'
    return 'Boa noite'
  }

  const formatDate = (date) => {
    const parsed = parseISO(date)
    if (isToday(parsed)) return 'Hoje'
    if (isTomorrow(parsed)) return 'Amanhã'
    return format(parsed, "EEEE, dd 'de' MMMM", { locale: ptBR })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <toast.ToastContainer />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {getGreeting()}, {profile?.full_name?.split(' ')[0] || 'Usuário'}!
          </h1>
          <p className="text-gray-500">
            {format(new Date(), "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
          </p>
        </div>
        <Link to="/booking" className="btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" />
          Nova Reserva
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-yellow-100 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
              <p className="text-sm text-gray-500">Pendentes</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.confirmed}</p>
              <p className="text-sm text-gray-500">Confirmadas</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.today}</p>
              <p className="text-sm text-gray-500">Hoje</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.thisWeek}</p>
              <p className="text-sm text-gray-500">Esta semana</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's schedule */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-600" />
              Agenda de Hoje
            </h2>
            <span className="text-sm text-gray-500">
              {todayReservations.length} reserva(s)
            </span>
          </div>

          {todayReservations.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Nenhuma reserva para hoje</p>
              <Link
                to="/booking"
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                Fazer uma reserva
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {todayReservations.map(reservation => (
                <ReservationCard
                  key={reservation.id}
                  reservation={reservation}
                  compact
                />
              ))}
            </div>
          )}
        </div>

        {/* Upcoming reservations */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" />
              Próximas Reservas
            </h2>
          </div>

          {upcomingReservations.length === 0 ? (
            <div className="text-center py-8">
              <XCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Nenhuma reserva agendada</p>
              <Link
                to="/booking"
                className="text-primary-600 hover:text-primary-700 text-sm font-medium"
              >
                Agendar agora
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingReservations.map(reservation => (
                <div
                  key={reservation.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-gray-900">{reservation.title}</p>
                    <p className="text-sm text-gray-500">
                      {formatDate(reservation.start_time)} •{' '}
                      {format(parseISO(reservation.start_time), 'HH:mm')}
                    </p>
                  </div>
                  <span
                    className={`badge ${
                      reservation.status === 'confirmed'
                        ? 'badge-confirmed'
                        : 'badge-pending'
                    }`}
                  >
                    {reservation.status === 'confirmed' ? 'Confirmada' : 'Pendente'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pending reservations that need action */}
      {stats.pending > 0 && (
        <div>
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            Reservas Pendentes
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reservations
              .filter(r => r.status === 'pending')
              .slice(0, 6)
              .map(reservation => (
                <ReservationCard
                  key={reservation.id}
                  reservation={reservation}
                  onConfirm={handleConfirm}
                  onCancel={handleCancel}
                />
              ))}
          </div>
        </div>
      )}

      {/* Quick access to resources */}
      <div>
        <h2 className="font-semibold text-gray-900 mb-4">Recursos Disponíveis</h2>
        <div className="flex gap-2 flex-wrap">
          {resources.slice(0, 6).map(resource => (
            <Link
              key={resource.id}
              to={`/booking?resource=${resource.id}`}
              className="px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-primary-300 transition-all"
            >
              {resource.name}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
