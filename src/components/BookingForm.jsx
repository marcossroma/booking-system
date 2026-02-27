import { useState } from 'react'
import { format, setHours, setMinutes, addMinutes } from 'date-fns'
import { Calendar, Clock, FileText, Loader2 } from 'lucide-react'

export default function BookingForm({
  selectedDate,
  selectedTime,
  selectedResource,
  onSubmit,
  loading = false
}) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [duration, setDuration] = useState(60)

  const canSubmit =
    selectedDate && selectedTime && selectedResource && title.trim() && !loading

  const getStartTime = () => {
    if (!selectedDate || !selectedTime) return null
    return setMinutes(setHours(selectedDate, selectedTime.hour), selectedTime.minute)
  }

  const getEndTime = () => {
    const start = getStartTime()
    if (!start) return null
    return addMinutes(start, duration)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!canSubmit) return

    const startTime = getStartTime()
    const endTime = getEndTime()

    onSubmit({
      resource_id: selectedResource.id,
      title: title.trim(),
      description: description.trim(),
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString()
    })
  }

  const startTime = getStartTime()
  const endTime = getEndTime()

  return (
    <form onSubmit={handleSubmit} className="card">
      <h3 className="font-semibold text-gray-900 mb-4">Detalhes da Reserva</h3>

      {/* Summary */}
      <div className="bg-gray-50 rounded-lg p-4 mb-6 space-y-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-gray-500">Recurso:</span>
          <span className="font-medium text-gray-900">
            {selectedResource?.name || 'Não selecionado'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span className="text-gray-500">Data:</span>
          <span className="font-medium text-gray-900">
            {selectedDate ? format(selectedDate, 'dd/MM/yyyy') : '-'}
          </span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Clock className="w-4 h-4 text-gray-400" />
          <span className="text-gray-500">Horário:</span>
          <span className="font-medium text-gray-900">
            {startTime && endTime
              ? `${format(startTime, 'HH:mm')} - ${format(endTime, 'HH:mm')}`
              : '-'}
          </span>
        </div>
      </div>

      {/* Form fields */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Título da reserva *
          </label>
          <div className="relative">
            <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Reunião de equipe"
              className="input pl-10"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Descrição (opcional)
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detalhes adicionais sobre a reserva..."
            rows={3}
            className="input resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Duração
          </label>
          <select
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="input"
          >
            <option value={30}>30 minutos</option>
            <option value={60}>1 hora</option>
            <option value={90}>1 hora e 30 minutos</option>
            <option value={120}>2 horas</option>
            <option value={180}>3 horas</option>
            <option value={240}>4 horas</option>
          </select>
        </div>
      </div>

      {/* Submit button */}
      <button
        type="submit"
        disabled={!canSubmit}
        className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Reservando...
          </>
        ) : (
          'Confirmar Reserva'
        )}
      </button>

      {!canSubmit && !loading && (
        <p className="text-xs text-gray-500 text-center mt-2">
          Preencha todos os campos para continuar
        </p>
      )}
    </form>
  )
}
