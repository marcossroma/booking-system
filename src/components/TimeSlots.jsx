import { useMemo } from 'react'
import {
  format,
  setHours,
  setMinutes,
  isBefore,
  isAfter,
  parseISO
} from 'date-fns'
import { Clock } from 'lucide-react'

export default function TimeSlots({
  selectedDate,
  selectedTime,
  onSelectTime,
  reservations = [],
  duration = 60
}) {
  const timeSlots = useMemo(() => {
    const slots = []
    const startHour = 8
    const endHour = 22

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        slots.push({ hour, minute })
      }
    }

    return slots
  }, [])

  const isSlotOccupied = (hour, minute) => {
    if (!selectedDate) return false

    const slotStart = setMinutes(setHours(selectedDate, hour), minute)
    const slotEnd = new Date(slotStart.getTime() + duration * 60 * 1000)

    return reservations.some(reservation => {
      if (reservation.status === 'cancelled') return false
      
      const resStart = parseISO(reservation.start_time)
      const resEnd = parseISO(reservation.end_time)

      return (
        (isBefore(slotStart, resEnd) && isAfter(slotEnd, resStart))
      )
    })
  }

  const isPastSlot = (hour, minute) => {
    if (!selectedDate) return false
    
    const now = new Date()
    const slotTime = setMinutes(setHours(selectedDate, hour), minute)
    
    return isBefore(slotTime, now)
  }

  if (!selectedDate) {
    return (
      <div className="card">
        <div className="flex items-center gap-2 text-gray-500 mb-4">
          <Clock className="w-5 h-5" />
          <h3 className="font-semibold">Horários Disponíveis</h3>
        </div>
        <p className="text-gray-400 text-sm">
          Selecione uma data para ver os horários disponíveis
        </p>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 text-gray-700 mb-4">
        <Clock className="w-5 h-5" />
        <h3 className="font-semibold">
          Horários - {format(selectedDate, 'dd/MM/yyyy')}
        </h3>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[300px] overflow-y-auto pr-2">
        {timeSlots.map(({ hour, minute }) => {
          const isOccupied = isSlotOccupied(hour, minute)
          const isPast = isPastSlot(hour, minute)
          const isSelected =
            selectedTime?.hour === hour && selectedTime?.minute === minute
          const isDisabled = isOccupied || isPast

          const timeStr = `${hour.toString().padStart(2, '0')}:${minute
            .toString()
            .padStart(2, '0')}`

          return (
            <button
              key={timeStr}
              onClick={() => !isDisabled && onSelectTime({ hour, minute })}
              disabled={isDisabled}
              className={`
                py-2 px-3 rounded-lg text-sm font-medium transition-all
                ${isSelected ? 'bg-primary-600 text-white' : ''}
                ${!isSelected && !isDisabled ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : ''}
                ${isOccupied && !isPast ? 'bg-red-50 text-red-300 cursor-not-allowed line-through' : ''}
                ${isPast ? 'bg-gray-50 text-gray-300 cursor-not-allowed' : ''}
              `}
            >
              {timeStr}
            </button>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100 text-xs text-gray-500">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-gray-100"></span>
          <span>Disponível</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded bg-red-50"></span>
          <span>Ocupado</span>
        </div>
      </div>
    </div>
  )
}
