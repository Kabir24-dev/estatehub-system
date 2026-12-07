import { Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './routes/ProtectedRoute';
import RoleRoute from './routes/RoleRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Properties from './pages/Properties';
import PropertyDetail from './pages/PropertyDetail';
import Profile from './pages/Profile';
import BecomeAgent from './pages/BecomeAgent';
import Wishlist from './pages/Wishlist';
import Inquiries from './pages/Inquiries';
import Appointments from './pages/Appointments';
import MyProperties from './pages/MyProperties';
import PropertyEdit from './pages/PropertyEdit';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminAgents from './pages/admin/AdminAgents';
import AdminApplications from './pages/admin/AdminApplications';

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Public pages */}
        <Route path="/properties" element={<Properties />} />
        <Route path="/properties/:id" element={<PropertyDetail />} />

        {/* Logged-in pages */}
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<Profile />} />
          <Route path="/become-agent" element={<BecomeAgent />} />

          <Route element={<RoleRoute allowed={['customer']} />}>
            <Route path="/wishlist" element={<Wishlist />} />
          </Route>

          <Route element={<RoleRoute allowed={['customer', 'agent']} />}>
            <Route path="/inquiries" element={<Inquiries />} />
            <Route path="/appointments" element={<Appointments />} />
          </Route>

          <Route element={<RoleRoute allowed={['agent']} />}>
            <Route path="/my-properties" element={<MyProperties />} />
            <Route path="/my-properties/new" element={<PropertyEdit />} />
            <Route path="/my-properties/:id/edit" element={<PropertyEdit />} />
          </Route>

          <Route element={<RoleRoute allowed={['admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/agents" element={<AdminAgents />} />
            <Route path="/admin/applications" element={<AdminApplications />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/properties" replace />} />
      </Routes>
    </>
  );
}