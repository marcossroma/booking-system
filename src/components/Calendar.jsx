import { useState, useMemo } from 'react'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  isToday,
  isBefore,
  startOfDay,
  addMonths,
  subMonths
} from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export default function Calendar({
  selectedDate,
  onSelectDate,
  reservations = [],
  blockedDates = []
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date())

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { locale: ptBR })
    const end = endOfWeek(endOfMonth(currentMonth), { locale: ptBR })
    return eachDayOfInterval({ start, end })
  }, [currentMonth])

  const reservationsByDate = useMemo(() => {
    const map = new Map()
    reservations.forEach(reservation => {
      const dateKey = format(new Date(reservation.start_time), 'yyyy-MM-dd')
      const existing = map.get(dateKey) || []
      map.set(dateKey, [...existing, reservation])
    })
    return map
  }, [reservations])

  const isDateBlocked = (date) => {
    return blockedDates.some(d => isSameDay(new Date(d), date))
  }

  const isPastDate = (date) => {
    return isBefore(date, startOfDay(new Date()))
  }

  const getReservationCount = (date) => {
    const dateKey = format(date, 'yyyy-MM-dd')
    return reservationsByDate.get(dateKey)?.length || 0
  }

  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-semibold text-gray-900">
          {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
        </h2>
        <div className="flex gap-1">
          <button
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Week days header */}
      <div className="grid grid-cols-7 mb-2">
        {weekDays.map(day => (
          <div
            key={day}
            className="text-center text-sm font-medium text-gray-500 py-2"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map(day => {
          const isSelected = selectedDate && isSameDay(day, selectedDate)
          const isCurrentMonth = isSameMonth(day, currentMonth)
          const isPast = isPastDate(day)
          const isBlocked = isDateBlocked(day)
          const reservationCount = getReservationCount(day)
          const isDisabled = isPast || isBlocked

          return (
            <button
              key={day.toISOString()}
              onClick={() => !isDisabled && onSelectDate(day)}
              disabled={isDisabled}
              className={`
                relative aspect-square p-1 rounded-lg text-sm font-medium transition-all
                ${!isCurrentMonth ? 'text-gray-300' : ''}
                ${isToday(day) && !isSelected ? 'ring-2 ring-primary-400' : ''}
                ${isSelected ? 'bg-primary-600 text-white' : ''}
                ${!isSelected && !isDisabled && isCurrentMonth ? 'hover:bg-gray-100' : ''}
                ${isPast ? 'text-gray-300 cursor-not-allowed' : ''}
                ${isBlocked && !isPast ? 'bg-red-50 text-red-300 cursor-not-allowed' : ''}
              `}
            >
              <span className="absolute top-1 left-1/2 -translate-x-1/2">
                {format(day, 'd')}
              </span>
              {reservationCount > 0 && isCurrentMonth && !isPast && (
                <span
                  className={`
                    absolute bottom-1 left-1/2 -translate-x-1/2 text-xs
                    ${isSelected ? 'text-primary-100' : 'text-primary-600'}
                  `}
                >
                  {reservationCount}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-primary-600"></span>
          <span>Selecionado</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full ring-2 ring-primary-400"></span>
          <span>Hoje</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-red-100"></span>
          <span>Bloqueado</span>
        </div>
      </div>
    </div>
  )
}
