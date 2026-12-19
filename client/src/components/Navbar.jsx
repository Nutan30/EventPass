import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="fixed top-0 w-full border-b bg-white/90 backdrop-blur z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl text-primary">
            <span className="text-yellow-500">⚡</span> EventPass
          </Link>

          <div className="flex items-center gap-4">
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary transition">
                  Login
                </Link>
                <Link to="/signup" className="px-4 py-2 bg-primary text-white rounded-md text-sm font-medium hover:bg-primary-dark transition">
                  Sign up
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/my-tickets"
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary transition"
                >
                  My Tickets
                </Link>
                {user.role === 'organizer' && (
                  <Link
                    to="/organizer/dashboard"
                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-primary transition"
                  >
                    Dashboard
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-md transition"
                >
                  Logout
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;