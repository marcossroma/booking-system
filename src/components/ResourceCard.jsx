import { Users, MapPin, Package } from 'lucide-react'

const typeLabels = {
  sala: 'Sala',
  quadra: 'Quadra',
  mesa: 'Mesa',
  area_lazer: 'Área de Lazer',
  auditorio: 'Auditório'
}

export default function ResourceCard({
  resource,
  selected = false,
  onClick,
  reservationCount = 0
}) {
  return (
    <button
      onClick={() => onClick?.(resource)}
      className={`
        card text-left w-full transition-all hover:shadow-md
        ${selected ? 'ring-2 ring-primary-500 bg-primary-50/50' : ''}
      `}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className={`
              w-10 h-10 rounded-lg flex items-center justify-center
              ${selected ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-600'}
            `}
          >
            <Package className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{resource.name}</h3>
            <span className="text-xs text-gray-500">
              {typeLabels[resource.type] || resource.type}
            </span>
          </div>
        </div>
        {reservationCount > 0 && (
          <span className="badge bg-primary-100 text-primary-700">
            {reservationCount} reservas
          </span>
        )}
      </div>

      {resource.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {resource.description}
        </p>
      )}

      <div className="flex items-center gap-4 text-sm text-gray-500">
        {resource.capacity && (
          <div className="flex items-center gap-1">
            <Users className="w-4 h-4" />
            <span>{resource.capacity} pessoas</span>
          </div>
        )}
        {resource.location && (
          <div className="flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            <span className="truncate">{resource.location}</span>
          </div>
        )}
      </div>
    </button>
  )
}
