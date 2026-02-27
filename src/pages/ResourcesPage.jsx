import { useState, useMemo } from 'react'
import { useResources } from '../hooks/useResources'
import { useReservations } from '../hooks/useReservations'
import { useAuth } from '../contexts/AuthContext'
import ResourceCard from '../components/ResourceCard'
import ReservationCard from '../components/ReservationCard'
import { useToast } from '../components/Toast'
import {
  Plus,
  Search,
  Package,
  X,
  Loader2,
  Users,
  MapPin,
  FileText
} from 'lucide-react'

export default function ResourcesPage() {
  const { isAdmin } = useAuth()
  const { resources, loading, createResource, updateResource, deleteResource } = useResources()
  const { reservations, confirmReservation, cancelReservation } = useReservations()
  const toast = useToast()

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedType, setSelectedType] = useState('')
  const [selectedResource, setSelectedResource] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [formLoading, setFormLoading] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    type: 'sala',
    capacity: 10,
    location: ''
  })

  const filteredResources = useMemo(() => {
    return resources.filter(r => {
      const matchSearch =
        !searchTerm ||
        r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        r.location?.toLowerCase().includes(searchTerm.toLowerCase())
      const matchType = !selectedType || r.type === selectedType
      return matchSearch && matchType
    })
  }, [resources, searchTerm, selectedType])

  const resourceTypes = useMemo(() => {
    return [...new Set(resources.map(r => r.type))]
  }, [resources])

  const resourceReservations = useMemo(() => {
    if (!selectedResource) return []
    return reservations.filter(r => r.resource_id === selectedResource.id)
  }, [reservations, selectedResource])

  const getReservationCount = (resourceId) => {
    return reservations.filter(
      r => r.resource_id === resourceId && r.status !== 'cancelled'
    ).length
  }

  const handleSubmitResource = async (e) => {
    e.preventDefault()
    setFormLoading(true)

    try {
      await createResource(formData)
      toast.success('Recurso criado com sucesso!')
      setShowForm(false)
      setFormData({
        name: '',
        description: '',
        type: 'sala',
        capacity: 10,
        location: ''
      })
    } catch (err) {
      toast.error(err.message)
    } finally {
      setFormLoading(false)
    }
  }

  const handleConfirm = async (id, version) => {
    try {
      await confirmReservation(id, version)
      toast.success('Reserva confirmada!')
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

  const typeLabels = {
    sala: 'Sala',
    quadra: 'Quadra',
    mesa: 'Mesa',
    area_lazer: 'Área de Lazer',
    auditorio: 'Auditório'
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
          <h1 className="text-2xl font-bold text-gray-900">Recursos</h1>
          <p className="text-gray-500">
            {resources.length} recurso(s) cadastrado(s)
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Novo Recurso
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome ou local..."
            className="input pl-10"
          />
        </div>
        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          className="input w-auto"
        >
          <option value="">Todos os tipos</option>
          {resourceTypes.map(type => (
            <option key={type} value={type}>
              {typeLabels[type] || type}
            </option>
          ))}
        </select>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Resources list */}
        <div className="lg:col-span-2 space-y-4">
          {filteredResources.length === 0 ? (
            <div className="card text-center py-12">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Nenhum recurso encontrado</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredResources.map(resource => (
                <ResourceCard
                  key={resource.id}
                  resource={resource}
                  selected={selectedResource?.id === resource.id}
                  onClick={setSelectedResource}
                  reservationCount={getReservationCount(resource.id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Resource details / Reservations */}
        <div className="space-y-4">
          {selectedResource ? (
            <>
              <div className="card">
                <div className="flex items-start justify-between mb-4">
                  <h2 className="font-semibold text-gray-900">
                    {selectedResource.name}
                  </h2>
                  <button
                    onClick={() => setSelectedResource(null)}
                    className="p-1 hover:bg-gray-100 rounded"
                  >
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  {selectedResource.description || 'Sem descrição'}
                </p>
                <div className="space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    <span>{typeLabels[selectedResource.type]}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    <span>Capacidade: {selectedResource.capacity} pessoas</span>
                  </div>
                  {selectedResource.location && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span>{selectedResource.location}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <h3 className="font-semibold text-gray-900 mb-4">
                  Reservas ({resourceReservations.length})
                </h3>
                {resourceReservations.length === 0 ? (
                  <p className="text-sm text-gray-500">
                    Nenhuma reserva para este recurso
                  </p>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {resourceReservations.map(reservation => (
                      <ReservationCard
                        key={reservation.id}
                        reservation={reservation}
                        onConfirm={handleConfirm}
                        onCancel={handleCancel}
                        compact
                      />
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="card text-center py-12">
              <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">
                Selecione um recurso para ver detalhes
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Create resource modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                Novo Recurso
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitResource} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Ex: Sala de Reunião A"
                  className="input"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo *
                </label>
                <select
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                  className="input"
                  required
                >
                  <option value="sala">Sala</option>
                  <option value="quadra">Quadra</option>
                  <option value="mesa">Mesa</option>
                  <option value="area_lazer">Área de Lazer</option>
                  <option value="auditorio">Auditório</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Capacidade
                </label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) =>
                    setFormData({ ...formData, capacity: Number(e.target.value) })
                  }
                  min={1}
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Localização
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  placeholder="Ex: Bloco A - 1º andar"
                  className="input"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descrição
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Detalhes sobre o recurso..."
                  rows={3}
                  className="input resize-none"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="btn-secondary flex-1"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="btn-primary flex-1 flex items-center justify-center gap-2"
                >
                  {formLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    'Criar Recurso'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
