import React, { useState } from 'react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import CreateGymModal from './components/CreateGymModal';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import GymAdminDashboard from './pages/GymAdminDashboard';
import RevenuePlans from './pages/RevenuePlans';
import SystemMonitor from './pages/SystemMonitor';
import SettingsView from './pages/SettingsView';
import AuditLogsView from './pages/AuditLogsView';
import Login from './pages/Login';

export default function App() {
  const [activeView, setActiveView] = useState('login');
  const [currentUser, setCurrentUser] = useState(null);
  const [isCreateGymOpen, setIsCreateGymOpen] = useState(false);
  const [selectedGym, setSelectedGym] = useState('Fitness Pro Gym');

  const [gyms, setGyms] = useState([
    { id: 1, name: 'Fitness Pro Gym', location: 'Bhubaneswar', owner: 'fitpro@gym.com', status: 'Active', members: 1250 },
    { id: 2, name: 'Iron House Gym', location: 'Cuttack', owner: 'ironhouse@gym.com', status: 'Active', members: 980 },
    { id: 3, name: 'Muscle Hub', location: 'Puri', owner: 'musclehub@gym.com', status: 'Inactive', members: 620 },
    { id: 4, name: 'Power Fitness', location: 'Rourkela', owner: 'powerfit@gym.com', status: 'Active', members: 720 },
  ]);

  const [members, setMembers] = useState([
    { name: 'Rahul Sharma', plan: 'Premium', status: 'Active', joined: '12 Jan 2025' },
    { name: 'Priya Singh', plan: 'Standard', status: 'Active', joined: '28 Feb 2025' },
    { name: 'Amit Kumar', plan: 'Premium', status: 'Active', joined: '10 Mar 2025' },
  ]);

  const handleLoginSuccess = (view, user) => {
    setActiveView(view);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setActiveView('login');
  };

  const handleGymCreated = (newGymData) => {
    const newGym = {
      id: gyms.length + 1,
      name: newGymData.name,
      location: newGymData.location,
      owner: newGymData.owner,
      status: 'Active',
      members: 1
    };
    setGyms([newGym, ...gyms]);
  };

  const handleAddMember = (newMember) => {
    setMembers([newMember, ...members]);
  };

  if (activeView === 'login' || !currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className='min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col font-sans'>
      <div className='flex flex-1 overflow-hidden'>
        <Sidebar 
          activeView={activeView} 
          setActiveView={setActiveView} 
          currentUser={currentUser} 
          onLogout={handleLogout} 
        />
        <div className='flex-1 flex flex-col overflow-hidden'>
          <Navbar currentUser={currentUser} />
          <main className='flex-1 overflow-y-auto p-8 bg-[#F8FAFC]'>
            {activeView === 'super-admin' && (
              <SuperAdminDashboard 
                gyms={gyms} 
                onOpenCreateGym={() => setIsCreateGymOpen(true)} 
                onSwitchToGymAdmin={() => setActiveView('gym-admin')} 
              />
            )}
            {activeView === 'gym-admin' && (
              <GymAdminDashboard 
                selectedGym={selectedGym} 
                setSelectedGym={setSelectedGym} 
                members={members} 
                onAddMember={handleAddMember}
              />
            )}
            {activeView === 'revenue' && <RevenuePlans />}
            {activeView === 'system' && <SystemMonitor />}
            {activeView === 'settings' && <SettingsView />}
            {activeView === 'logs' && <AuditLogsView />}
          </main>
        </div>
      </div>

      <CreateGymModal 
        isOpen={isCreateGymOpen} 
        onClose={() => setIsCreateGymOpen(false)} 
        onGymCreated={handleGymCreated} 
      />
    </div>
  );
}
