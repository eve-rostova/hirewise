import { Routes, Route } from 'react-router-dom';
import { Landing } from './pages/Landing';
import { Generate } from './pages/Generate';
import { Dashboard } from './pages/Dashboard';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/generate" element={<Generate />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}
