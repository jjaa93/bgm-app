import { Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom'
import { Home, CalendarDays, Activity, User } from 'lucide-react'
import { useStore } from './store'

import Login from './screens/Login'
import Dashboard from './screens/Dashboard'
import TrainingInput from './screens/TrainingInput'
import LoadResult from './screens/LoadResult'
import WeeklyPlan from './screens/WeeklyPlan'
import Monitoring from './screens/Monitoring'
import CoachPanel from './screens/CoachPanel'
import Report from './screens/Report'
import Profile from './screens/Profile'
import ModelInfo from './screens/ModelInfo'
import Admin from './screens/Admin'

const NAV = [
  { to: '/', icon: Home, label: 'Bosh sahifa' },
  { to: '/plan', icon: CalendarDays, label: 'Kalendar' },
  { to: '/monitoring', icon: Activity, label: 'Monitoring' },
  { to: '/profile', icon: User, label: 'Profil' },
]

function BottomNav() {
  return (
    <nav
      className="sticky bottom-0 z-30 bg-white border-t border-slate-200"
      style={{ paddingBottom: 'var(--safe-bottom)' }}
    >
      <div className="grid grid-cols-4">
        {NAV.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2.5 text-[10px] font-medium transition ${
                isActive ? 'text-brand-700' : 'text-slate-400'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={21} strokeWidth={isActive ? 2.4 : 1.9} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

export default function App() {
  const { loggedIn, isAdmin, isCoach } = useStore()
  const loc = useLocation()

  if (!loggedIn) {
    return (
      <div className="app-shell flex flex-col">
        <Routes>
          <Route path="*" element={<Login />} />
        </Routes>
      </div>
    )
  }

  const hideNav = ['/input', '/result', '/report', '/model', '/admin'].some((p) =>
    loc.pathname.startsWith(p),
  )

  return (
    <div className="app-shell flex flex-col">
      <main className="flex-1 flex flex-col min-h-0">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/input" element={<TrainingInput />} />
          <Route path="/result/:id" element={<LoadResult />} />
          <Route path="/plan" element={<WeeklyPlan />} />
          <Route path="/monitoring" element={<Monitoring />} />
          <Route path="/coach" element={isCoach ? <CoachPanel /> : <Navigate to="/" replace />} />
          <Route path="/admin" element={isAdmin ? <Admin /> : <Navigate to="/" replace />} />
          <Route path="/report" element={<Report />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/model" element={<ModelInfo />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!hideNav && <BottomNav />}
    </div>
  )
}
