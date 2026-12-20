import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { useNavigate, useParams } from 'react-router-dom';
import { checkinApi } from '../../api/checkin.api';
import ErrorMessage from '../../components/ErrorMessage';

const Scanner = () => {
  const { id: eventId } = useParams();
  const navigate = useNavigate();
  const [scanning, setScanning] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState(null);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const scannerRef = useRef(null);

  const stopScanner = async () => {
    if (!scannerRef.current) return;
    try {
      await scannerRef.current.stop();
    } catch {
      // The scanner may already have stopped.
    }
  };

  const submitTicket = async (ticketCode) => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    setScanning(false);
    setManualMode(false);

    try {
      await stopScanner();
      const { data } = await checkinApi.checkIn(ticketCode);
      setResult({
        type: 'success',
        name: data.data.attendee,
        checkInAt: data.data.checkInAt,
        ticketCode: data.data.ticketCode,
      });
    } catch (err) {
      setResult({
        type: 'error',
        message: err.response?.data?.message || 'Check-in failed',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleScanSuccess = (decodedText) => {
    submitTicket(decodedText);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    const ticketCode = manualCode.trim();
    if (!ticketCode) return;
    submitTicket(ticketCode);
  };

  useEffect(() => {
    if (!scanning || manualMode) return undefined;

    let cancelled = false;
    const qrCode = new Html5Qrcode('qr-reader');
    scannerRef.current = qrCode;

    qrCode.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: 250 },
      handleScanSuccess,
      () => {}
    ).catch(() => {
      if (!cancelled) {
        setCameraError('Unable to access the camera');
        setScanning(false);
        setManualMode(true);
      }
    });

    return () => {
      cancelled = true;
      qrCode.stop().catch(() => {});
      if (scannerRef.current === qrCode) scannerRef.current = null;
    };
  }, [scanning, manualMode]);

  const startScanner = () => {
    isSubmittingRef.current = false;
    setIsSubmitting(false);
    setResult(null);
    setError(null);
    setCameraError(null);
    setManualMode(false);
    setManualCode('');
    setScanning(true);
  };

  const resetResult = () => {
    setResult(null);
    setError(null);
    setCameraError(null);
    setManualCode('');
    isSubmittingRef.current = false;
    setIsSubmitting(false);
    setManualMode(false);
    setScanning(true);
  };

  const switchToManual = async () => {
    await stopScanner();
    setScanning(false);
    setManualMode(true);
    setResult(null);
    setError(null);
  };

  if (result) {
    const isSuccess = result.type === 'success';
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-8 bg-gray-50">
        <div className={`p-6 rounded-lg shadow-lg max-w-md w-full border ${
          isSuccess ? 'border-green-400 bg-green-50' : 'border-red-400 bg-red-50'
        }`}>
          <h2 className={`text-2xl font-bold mb-2 ${isSuccess ? 'text-green-800' : 'text-red-800'}`}>
            {isSuccess ? 'Check-in Successful' : 'Check-in Error'}
          </h2>
          {isSuccess ? (
            <>
              <p className="text-lg text-gray-700 mb-2">Welcome, {result.name}!</p>
              <p className="text-sm text-gray-600 mb-4">
                Checked in at: {new Date(result.checkInAt).toLocaleString()}
              </p>
              <p className="text-sm font-mono text-gray-600 mb-4">Ticket: {result.ticketCode}</p>
            </>
          ) : (
            <p className="text-lg text-red-700 mb-4">{result.message}</p>
          )}
          <button
            onClick={resetResult}
            className={`px-6 py-2 rounded-md font-medium transition ${
              isSuccess
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-red-600 text-white hover:bg-red-700'
            }`}
          >
            Scan Another Ticket
          </button>
        </div>
        <p className="mt-4 text-sm text-gray-500">Event: {eventId}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow p-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-gray-900">Event Check-In</h1>
            <p className="text-sm text-gray-500">Scan QR tickets at the gate</p>
          </div>
          <button
            onClick={() => navigate('/organizer/dashboard')}
            className="text-sm text-primary hover:underline"
          >
            ← Back to Dashboard
          </button>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto p-6">
        {cameraError && <ErrorMessage message={cameraError} />}

        {scanning && !manualMode ? (
          <div className="bg-white rounded-xl shadow p-8 text-center">
            <div className="w-64 h-64 mx-auto mb-6 border-4 border-dashed border-primary rounded-lg relative overflow-hidden">
              <div id="qr-reader" />
            </div>
            <p className="text-gray-600 mb-4">Point camera at the QR code</p>
            <button
              onClick={switchToManual}
              className="text-sm text-gray-600 hover:text-primary underline"
            >
              Enter ticket code manually
            </button>
          </div>
        ) : (
          <>
            {error && <ErrorMessage message={error} />}

            {manualMode && (
              <div className="bg-white rounded-xl shadow p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Manual Ticket Entry</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Camera access unavailable. Enter the ticket code manually.
                </p>
                <form onSubmit={handleManualSubmit} className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ticket Code
                    </label>
                    <input
                      type="text"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder="e.g., a1b2c3d4"
                      className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-primary outline-none"
                      autoFocus
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition disabled:opacity-50"
                  >
                    Check In
                  </button>
                </form>
                <button
                  onClick={startScanner}
                  className="mt-3 w-full py-2 text-sm text-primary hover:underline"
                >
                  Try Camera Again
                </button>
              </div>
            )}

            {!scanning && !manualMode && (
              <div className="bg-white rounded-xl shadow p-8 text-center">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Event Check-In</h3>
                <p className="text-gray-600 mb-6">
                  Use your camera to scan the QR code on the attendee's ticket,
                  or enter the code manually.
                </p>
                <button
                  onClick={startScanner}
                  className="w-full py-3 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition"
                >
                  Start Scanner
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Scanner;
