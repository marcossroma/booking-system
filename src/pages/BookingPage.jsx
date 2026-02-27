import { useState, useEffect, useMemo } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { useResources } from '../hooks/useResources'
import { useReservations } from '../hooks/useReservations'
import Calendar from '../components/Calendar'
import TimeSlots from '../components/TimeSlots'
import BookingForm from '../components/BookingForm'
import ResourceCard from '../components/ResourceCard'
import { useToast } from '../components/Toast'
import { ChevronLeft, Search } from 'lucide-react'

export default function BookingPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()

  const { resources, loading: resourcesLoading } = useResources()
  const [selectedResource, setSelectedResource] = useState(null)
  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedTime, setSelectedTime] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { reservations, createReservation } = useReservations(selectedResource?.id)

  useEffect(() => {
    const resourceId = searchParams.get('resource')
    if (resourceId && resources.length > 0) {
      const resource = resources.find(r => r.id === resourceId)
      if (resource) {
        setSelectedResource(resource)
      }
    }
  }, [searchParams, resources])

  const filteredResources = useMemo(() => {
    if (!searchTerm) return resources
    const term = searchTerm.toLowerCase()
    return resources.filter(
      r =>
        r.name.toLowerCase().includes(term) ||
        r.type.toLowerCase().includes(term) ||
        r.location?.toLowerCase().includes(term)
    )
  }, [resources, searchTerm])

  const resourceTypes = useMemo(() => {
    return [...new Set(resources.map(r => r.type))]
  }, [resources])

  const handleSubmit = async (data) => {
    setSubmitting(true)
    try {
      await createReservation(data)
      toast.success('Reserva criada com sucesso!')
      navigate('/')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleResourceSelect = (resource) => {
    setSelectedResource(resource)
    setSelectedDate(null)
    setSelectedTime(null)
  }

  const handleBack = () => {
    if (selectedTime) {
      setSelectedTime(null)
    } else if (selectedDate) {
      setSelectedDate(null)
    } else if (selectedResource) {
      setSelectedResource(null)
    }
  }

  const currentStep = selectedResource
    ? selectedDate
      ? selectedTime
        ? 4
        : 3
      : 2
    : 1

  const steps = [
    { number: 1, label: 'Recurso' },
    { number: 2, label: 'Data' },
    { number: 3, label: 'Horário' },
    { number: 4, label: 'Confirmar' }
  ]

  if (resourcesLoading) {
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
      <div className="flex items-center gap-4">
        {currentStep > 1 && (
          <button
            onClick={handleBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nova Reserva</h1>
          <p className="text-gray-500">
            {currentStep === 1 && 'Escolha o recurso que deseja reservar'}
            {currentStep === 2 && `Selecione a data para ${selectedResource?.name}`}
            {currentStep === 3 && 'Escolha o horário disponível'}
            {currentStep === 4 && 'Confirme os detalhes da reserva'}
          </p>
        </div>
      </div>

      {/* Progress steps */}
      <div className="flex items-center justify-between max-w-2xl">
        {steps.map((step, index) => (
          <div key={step.number} className="flex items-center">
            <div
              className={`
                flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
                ${
                  currentStep >= step.number
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-200 text-gray-500'
                }
              `}
            >
              {step.number}
            </div>
            <span
              className={`ml-2 text-sm hidden sm:block ${
                currentStep >= step.number ? 'text-gray-900' : 'text-gray-400'
              }`}
            >
              {step.label}
            </span>
            {index < steps.length - 1 && (
              <div
                className={`w-12 sm:w-24 h-0.5 mx-2 ${
                  currentStep > step.number ? 'bg-primary-600' : 'bg-gray-200'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* Step 1: Select resource */}
      {!selectedResource && (
        <div className="space-y-4">
          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar recursos..."
              className="input pl-10"
            />
          </div>

          {/* Resources by type */}
          {resourceTypes.map(type => {
            const typeResources = filteredResources.filter(r => r.type === type)
            if (typeResources.length === 0) return null

            const typeLabels = {
              sala: 'Salas',
              quadra: 'Quadras',
              mesa: 'Mesas',
              area_lazer: 'Áreas de Lazer',
              auditorio: 'Auditórios'
            }

            return (
              <div key={type}>
                <h3 className="font-semibold text-gray-900 mb-3">
                  {typeLabels[type] || type}
                </h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {typeResources.map(resource => (
                    <ResourceCard
                      key={resource.id}
                      resource={resource}
                      onClick={handleResourceSelect}
                    />
                  ))}
                </div>
              </div>
            )
          })}

          {filteredResources.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">Nenhum recurso encontrado</p>
            </div>
          )}
        </div>
      )}

      {/* Steps 2-4: Calendar, Time, Form */}
      {selectedResource && (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Selected resource info */}
          <div className="lg:col-span-3">
            <ResourceCard
              resource={selectedResource}
              selected
              onClick={() => {}}
            />
          </div>

          {/* Calendar */}
          <div>
            <Calendar
              selectedDate={selectedDate}
              onSelectDate={(date) => {
                setSelectedDate(date)
                setSelectedTime(null)
              }}
              reservations={reservations}
            />
          </div>

          {/* Time slots */}
          <div>
            <TimeSlots
              selectedDate={selectedDate}
              selectedTime={selectedTime}
              onSelectTime={setSelectedTime}
              reservations={reservations}
            />
          </div>

          {/* Booking form */}
          <div>
            <BookingForm
              selectedDate={selectedDate}
              selectedTime={selectedTime}
              selectedResource={selectedResource}
              onSubmit={handleSubmit}
              loading={submitting}
            />
          </div>
        </div>
      )}
    </div>
  )
}
