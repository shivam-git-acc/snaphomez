import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { UserProvider, useUser } from './context/UserContext'
import Login from './pages/Login'
import Home from './pages/Home'
import Admin from './pages/Admin'
import HouseDetails from './pages/HouseDetails'
import MyMatches from './pages/MyMatches'

function ProtectedRoute({ children }) {
  const { user } = useUser()
  return user ? children : <Navigate to="/login" replace />
}

function PublicRoute({ children }) {
  const { user } = useUser()
  return user ? <Navigate to="/" replace /> : children
}

export default function App() {
  return (
    <BrowserRouter>
      <UserProvider>
        <Routes>
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
          <Route path="/matches" element={<ProtectedRoute><MyMatches /></ProtectedRoute>} />
          <Route path="/houses/:id" element={<ProtectedRoute><HouseDetails /></ProtectedRoute>} />
          <Route path="/*" element={<ProtectedRoute><Home /></ProtectedRoute>} />
        </Routes>
      </UserProvider>
    </BrowserRouter>
  )
}
