/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';

const PortfolioContext = createContext(null);

export function PortfolioProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  useEffect(() => {
    let alive = true;
    api.get('/api/portfolio')
      .then((data) => {
        if (!alive) return;
        if (data.profile?.siteTitle) document.title = data.profile.siteTitle;
        setState({ loading: false, error: null, data });
      })
      .catch((error) => alive && setState({ loading: false, error, data: null }));
    return () => { alive = false; };
  }, []);

  return <PortfolioContext.Provider value={state}>{children}</PortfolioContext.Provider>;
}

export const usePortfolio = () => useContext(PortfolioContext).data;
export const usePortfolioState = () => useContext(PortfolioContext);
