import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Signup from './pages/Signup';
import NotFound from './pages/NotFound';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div className="pt-16 p-4">Welcome to EventPass</div>
              </ProtectedRoute>
            }
          />
          <Route path="/my-tickets" element={<ProtectedRoute><div className="pt-16 p-4">My Tickets</div></ProtectedRoute>} />
          <Route path="/organizer/dashboard" element={<ProtectedRoute role="organizer"><div className="pt-16 p-4">Organizer Dashboard</div></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;