import { useState } from 'react'
import { Routes, Route, useNavigate } from 'react-router-dom'
import Navbar from './components/Navbar'
import AddLeadModal from './components/AddLeadModal'
import { ToastProvider, useToast } from './components/Toast'
import Dashboard from './pages/Dashboard'
import LeadsList from './pages/LeadsList'
import LeadDetail from './pages/LeadDetail'
import Analytics from './pages/Analytics'

function AppContent() {
  const [modalOpen, setModalOpen] = useState(false)
  const navigate = useNavigate()
  const { showToast } = useToast()

  const handleLeadCreated = () => {
    showToast('Submitted! AI is qualifying...')
    navigate('/leads')
  }

  return (
    <>
      <Navbar onAddLead={() => setModalOpen(true)} />
      <main className="pt-16 px-6 pb-12 max-w-7xl mx-auto">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/leads" element={<LeadsList />} />
          <Route path="/leads/:id" element={<LeadDetail />} />
          <Route path="/analytics" element={<Analytics />} />
        </Routes>
      </main>
      <AddLeadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={handleLeadCreated}
      />
    </>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  )
}
