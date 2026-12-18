import React from 'react';
import Portfolio from './components/Portfolio';
import { PortfolioProvider, usePortfolioState } from './context/PortfolioContext';

function Gate() {
  const { loading, error, data } = usePortfolioState();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark">
        <div className="h-10 w-10 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-dark text-gray-400 px-6 text-center">
        Gagal memuat portfolio. Silakan muat ulang halaman.
      </div>
    );
  }
  return <Portfolio />;
}

function App() {
  return (
    <PortfolioProvider>
      <div className="min-h-screen bg-dark text-white selection:bg-primary selection:text-white">
        <Gate />
      </div>
    </PortfolioProvider>
  );
}

export default App;
