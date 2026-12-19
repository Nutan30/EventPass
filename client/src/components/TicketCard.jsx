import QRCode from 'qrcode.react';
import { formatDateTime } from '../utils/formatDate';
import { formatMoney } from '../utils/formatMoney';

const STATUS_CONFIG = {
  registered: { label: 'Active', color: 'bg-green-100 text-green-700 border-green-200' },
  checked_in: { label: 'Checked In', color: 'bg-blue-100 text-blue-700 border-blue-200' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700 border-red-200' },
  pending_payment: { label: 'Pending Payment', color: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  expired: { label: 'Expired', color: 'bg-gray-100 text-gray-700 border-gray-200' },
};

const TicketCard = ({ ticket, onCancel }) => {
  const event = ticket.event || {};
  const statusConfig = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.registered;
  const isActive = ticket.status === 'registered';
  const isCancelled = ticket.status === 'cancelled';
  const isClosed = isActive && event.registrationDeadline
    ? new Date(event.registrationDeadline) <= new Date()
    : false;

  return (
    <div className="bg-white rounded-xl border shadow-sm p-6">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-bold text-lg text-gray-900">{event.title || 'Untitled Event'}</h3>
          <p className="text-sm text-gray-600">{event.venue || 'Venue TBD'}</p>
        </div>
        <span className={`px-2.5 py-1 rounded text-xs font-semibold border ${statusConfig.color}`}>
          {statusConfig.label}
        </span>
      </div>

      <div className="flex flex-col md:flex-row md:items-center gap-6 mb-6">
        <div className="flex-1 max-w-xs">
          <div className="flex flex-col items-center justify-center p-4 bg-gray-50 rounded-lg border border-gray-200">
            <QRCode value={ticket.ticketCode} size={160} />
            <p className="mt-3 text-sm font-mono text-gray-700 break-all">{ticket.ticketCode}</p>
          </div>
        </div>
        <div className="flex-1 space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded border">
            <span className="text-sm text-gray-600">Date</span>
            <span className="text-sm font-medium text-gray-900">{formatDateTime(event.startsAt)}</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded border">
            <span className="text-sm text-gray-600">Fee</span>
            <span className="text-sm font-medium text-gray-900">{formatMoney(event.fee || 0)}</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded border">
            <span className="text-sm text-gray-600">Status</span>
            <span className="text-sm font-medium">{statusConfig.label}</span>
          </div>
        </div>
      </div>

      {isCancelled ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
          <p className="text-red-700 text-sm font-medium">This ticket has been cancelled.</p>
        </div>
      ) : (
        <button
          onClick={onCancel}
          disabled={isClosed}
          className={`w-full py-3 rounded-lg font-medium transition ${
            isClosed
              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
              : 'bg-red-600 text-white hover:bg-red-700'
          }`}
        >
          {isClosed ? 'Cancellation Closed' : 'Cancel Registration'}
        </button>
      )}
    </div>
  );
};

export default TicketCard;